#!/usr/bin/env node
/**
 * Zero-Daemon AWS CloudWatch Metrics & Error Log Shipper for Magnevents EC2.
 * Uses EC2 IMDSv2 IAM instance profile credentials + Node.js native SigV4 signing,
 * avoiding a heavy background agent process (~80 MB RAM saved on t4g.micro).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { execSync } from 'node:child_process';

const AWS_REGION = process.env.AWS_REGION || 'ap-southeast-2';
const NAMESPACE = process.env.CLOUDWATCH_NAMESPACE || 'Magnevents/EC2';
const LOG_GROUP = process.env.CLOUDWATCH_LOG_GROUP || '/magnevents/ec2/nginx-errors';
const ERROR_LOG_PATH = process.env.ERROR_LOG_PATH || '/var/log/magnevents-nginx/error.log';
const AUDIT_LOG_PATH = process.env.AUDIT_LOG_PATH || '/var/log/magnevents-nginx/bot_audit.log';
const CURSOR_PATH = process.env.CW_LOG_CURSOR_PATH || '/tmp/magnevents-cw-cursor.json';

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

export function buildSigV4Headers({
  method,
  host,
  path = '/',
  service,
  region,
  body = '',
  credentials,
  targetHeader = null,
  contentType = 'application/x-www-form-urlencoded; charset=utf-8',
  now = new Date(),
}) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const headerMap = {
    'content-type': contentType,
    host,
    'x-amz-date': amzDate,
  };
  if (credentials.Token) {
    headerMap['x-amz-security-token'] = credentials.Token;
  }
  if (targetHeader) {
    headerMap['x-amz-target'] = targetHeader;
  }

  const sortedKeys = Object.keys(headerMap).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headerMap[k]}\n`).join('');
  const signedHeaders = sortedKeys.join(';');

  const canonicalRequest = [
    method.toUpperCase(),
    path,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${credentials.SecretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  const auth = `AWS4-HMAC-SHA256 Credential=${credentials.AccessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outHeaders = {
    'Content-Type': contentType,
    'X-Amz-Date': amzDate,
    Authorization: auth,
  };
  if (credentials.Token) outHeaders['X-Amz-Security-Token'] = credentials.Token;
  if (targetHeader) outHeaders['X-Amz-Target'] = targetHeader;
  return outHeaders;
}

async function fetchImdsCredentials() {
  const tokenRes = await fetch('http://169.254.169.254/latest/api/token', {
    method: 'PUT',
    headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '60' },
    signal: AbortSignal.timeout(2000),
  });
  if (!tokenRes.ok) throw new Error(`IMDSv2 token error: ${tokenRes.status}`);
  const imdsToken = await tokenRes.text();

  const headers = { 'X-aws-ec2-metadata-token': imdsToken };
  const [instanceIdRes, roleListRes] = await Promise.all([
    fetch('http://169.254.169.254/latest/meta-data/instance-id', { headers, signal: AbortSignal.timeout(2000) }),
    fetch('http://169.254.169.254/latest/meta-data/iam/security-credentials/', { headers, signal: AbortSignal.timeout(2000) }),
  ]);

  if (!instanceIdRes.ok || !roleListRes.ok) {
    throw new Error('EC2 IAM instance profile not attached yet');
  }
  const instanceId = (await instanceIdRes.text()).trim();
  const roleName = (await roleListRes.text()).trim().split(/\r?\n/)[0];
  if (!roleName) throw new Error('Empty IAM role name from IMDSv2');

  const credsRes = await fetch(
    `http://169.254.169.254/latest/meta-data/iam/security-credentials/${encodeURIComponent(roleName)}`,
    { headers, signal: AbortSignal.timeout(2000) }
  );
  if (!credsRes.ok) throw new Error(`IMDSv2 credentials error: ${credsRes.status}`);
  const credentials = await credsRes.json();
  return { instanceId, credentials };
}

function collectHostTelemetry() {
  const run = (cmd) => {
    try {
      return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return '';
    }
  };

  const memPct = Number(run("free | awk '/Mem:/ {printf(\"%.1f\", $3/$2 * 100)}'")) || 0;
  const swapPct = Number(run("free | awk '/Swap:/ {if ($2>0) printf(\"%.1f\", $3/$2 * 100); else print 0}'")) || 0;
  const diskPct = Number(run("df -P / | awk 'NR==2 {gsub(\"%\",\"\",$5); print $5}'")) || 0;
  const nextjsState = run("docker inspect -f '{{.State.Health.Status}}' magnevents-nextjs");
  const nginxState = run("docker inspect -f '{{.State.Health.Status}}' magnevents-nginx");
  const appHealthy = nextjsState === 'healthy' && nginxState === 'healthy' ? 1 : 0;
  const load1m = os.loadavg()[0] || 0;

  let sslDaysLeft = -1;
  for (const candidate of ['magnevents.in', 'www.magnevents.in']) {
    const certPath = `/etc/letsencrypt/live/${candidate}/fullchain.pem`;
    if (fs.existsSync(certPath)) {
      const endDateStr = run(`openssl x509 -enddate -noout -in "${certPath}" | cut -d= -f2`);
      const expMs = Date.parse(endDateStr);
      if (!Number.isNaN(expMs)) {
        sslDaysLeft = Math.floor((expMs - Date.now()) / 86400000);
        break;
      }
    }
  }

  let count429 = 0;
  let count5xx = 0;
  if (fs.existsSync(AUDIT_LOG_PATH)) {
    const cutoffSec = Date.now() / 1000 - 300;
    const lines = fs.readFileSync(AUDIT_LOG_PATH, 'utf8').split(/\r?\n/).slice(-3000);
    for (const line of lines) {
      if (!line.includes('|')) continue;
      const parts = line.split('|');
      const status = parts[1];
      const ts = Number(parts[5] || 0);
      if (ts && ts < cutoffSec) continue;
      if (status === '429') count429 += 1;
      else if (status && status.startsWith('5')) count5xx += 1;
    }
  }

  return {
    memPct,
    swapPct,
    diskPct,
    appHealthy,
    load1m: Number(load1m.toFixed(2)),
    sslDaysLeft,
    count429,
    count5xx,
  };
}

export function buildPutMetricDataFormBody({ namespace, instanceId, telemetry }) {
  const params = new URLSearchParams();
  params.set('Action', 'PutMetricData');
  params.set('Version', '2010-08-01');
  params.set('Namespace', namespace);

  const metrics = [
    { name: 'MemoryUsedPct', unit: 'Percent', value: telemetry.memPct },
    { name: 'SwapUsedPct', unit: 'Percent', value: telemetry.swapPct },
    { name: 'DiskUsedPct', unit: 'Percent', value: telemetry.diskPct },
    { name: 'AppHealthy', unit: 'Count', value: telemetry.appHealthy },
    { name: 'LoadAvg1m', unit: 'Count', value: telemetry.load1m },
    { name: 'RateLimit429Count', unit: 'Count', value: telemetry.count429 },
    { name: 'Http5xxCount', unit: 'Count', value: telemetry.count5xx },
  ];
  if (telemetry.sslDaysLeft >= 0) {
    metrics.push({ name: 'SslDaysLeft', unit: 'Count', value: telemetry.sslDaysLeft });
  }

  metrics.forEach((m, idx) => {
    const n = idx + 1;
    params.set(`MetricData.member.${n}.MetricName`, m.name);
    params.set(`MetricData.member.${n}.Unit`, m.unit);
    params.set(`MetricData.member.${n}.Value`, String(m.value));
    params.set(`MetricData.member.${n}.Dimensions.member.1.Name`, 'InstanceId');
    params.set(`MetricData.member.${n}.Dimensions.member.1.Value`, instanceId);
  });

  return params.toString();
}

async function pushErrorLogs({ credentials, instanceId }) {
  if (!fs.existsSync(ERROR_LOG_PATH)) return { pushed: 0 };

  let lastOffset = 0;
  try {
    if (fs.existsSync(CURSOR_PATH)) {
      const saved = JSON.parse(fs.readFileSync(CURSOR_PATH, 'utf8'));
      lastOffset = Number(saved.offset || 0);
    }
  } catch {}

  const stat = fs.statSync(ERROR_LOG_PATH);
  if (stat.size < lastOffset) lastOffset = 0; // rotated
  if (stat.size === lastOffset) return { pushed: 0 };

  const bytesToRead = Math.min(stat.size - lastOffset, 65536);
  const fd = fs.openSync(ERROR_LOG_PATH, 'r');
  const buf = Buffer.alloc(bytesToRead);
  fs.readSync(fd, buf, 0, bytesToRead, stat.size - bytesToRead);
  fs.closeSync(fd);

  const lines = buf
    .toString('utf8')
    .split(/\r?\n/)
    .filter((l) => /\[(error|crit|alert|emerg)\]/i.test(l))
    .slice(-25);

  fs.writeFileSync(CURSOR_PATH, JSON.stringify({ offset: stat.size, updatedAt: new Date().toISOString() }));
  if (lines.length === 0) return { pushed: 0 };

  const logsHost = `logs.${AWS_REGION}.amazonaws.com`;
  const callLogs = async (target, payloadObj) => {
    const body = JSON.stringify(payloadObj);
    const headers = buildSigV4Headers({
      method: 'POST',
      host: logsHost,
      service: 'logs',
      region: AWS_REGION,
      body,
      credentials,
      targetHeader: `Logs_20140328.${target}`,
      contentType: 'application/x-amz-json-1.1',
    });
    return fetch(`https://${logsHost}/`, { method: 'POST', headers, body, signal: AbortSignal.timeout(5000) });
  };

  const streamName = `${instanceId}-nginx-errors`;
  await callLogs('CreateLogGroup', { logGroupName: LOG_GROUP }).catch(() => {});
  await callLogs('CreateLogStream', { logGroupName: LOG_GROUP, logStreamName: streamName }).catch(() => {});

  let sequenceToken;
  try {
    const descRes = await callLogs('DescribeLogStreams', {
      logGroupName: LOG_GROUP,
      logStreamNamePrefix: streamName,
    });
    if (descRes.ok) {
      const descJson = await descRes.json();
      sequenceToken = descJson?.logStreams?.[0]?.uploadSequenceToken;
    }
  } catch {}

  const nowMs = Date.now();
  const logEvents = lines.map((message, i) => ({
    timestamp: nowMs - (lines.length - 1 - i),
    message: message.slice(0, 2048),
  }));

  const putBody = { logGroupName: LOG_GROUP, logStreamName: streamName, logEvents };
  if (sequenceToken) putBody.sequenceToken = sequenceToken;
  await callLogs('PutLogEvents', putBody).catch(() => {});
  return { pushed: logEvents.length };
}

async function main() {
  const { instanceId, credentials } = await fetchImdsCredentials();
  const telemetry = collectHostTelemetry();

  const cwHost = `monitoring.${AWS_REGION}.amazonaws.com`;
  const formBody = buildPutMetricDataFormBody({
    namespace: NAMESPACE,
    instanceId,
    telemetry,
  });

  const cwHeaders = buildSigV4Headers({
    method: 'POST',
    host: cwHost,
    service: 'monitoring',
    region: AWS_REGION,
    body: formBody,
    credentials,
  });

  const res = await fetch(`https://${cwHost}/`, {
    method: 'POST',
    headers: cwHeaders,
    body: formBody,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`CloudWatch PutMetricData failed HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const logResult = await pushErrorLogs({ credentials, instanceId });
  if (!process.argv.includes('--quiet')) {
    console.log(JSON.stringify({ ok: true, instanceId, namespace: NAMESPACE, telemetry, logsPushed: logResult.pushed }));
  }
}

const isMain = process.argv[1] && import.meta.url.endsWith(fs.realpathSync(process.argv[1]).replace(/\\/g, '/'));
if (isMain) {
  main().catch((err) => {
    if (!process.argv.includes('--quiet')) {
      console.error(JSON.stringify({ ok: false, error: err.message }));
    }
    process.exit(1);
  });
}
