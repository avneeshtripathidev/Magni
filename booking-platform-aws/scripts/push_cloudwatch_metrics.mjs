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
  includeContentSha256 = false,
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
  if (includeContentSha256 || service === 's3') {
    headerMap['x-amz-content-sha256'] = payloadHash;
  }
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
  if (includeContentSha256 || service === 's3') outHeaders['x-amz-content-sha256'] = payloadHash;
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

function decodeXmlEntities(text = '') {
  return String(text)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractXmlTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return m ? decodeXmlEntities(m[1].trim()) : '';
}

function extractTopLevelMembers(sectionXml) {
  const members = [];
  const tokenRe = /<(\/?)member>/g;
  let depth = 0;
  let startIdx = -1;
  let match;
  while ((match = tokenRe.exec(sectionXml)) !== null) {
    const isClose = match[1] === '/';
    if (!isClose) {
      if (depth === 0) startIdx = match.index + match[0].length;
      depth += 1;
    } else {
      depth -= 1;
      if (depth === 0 && startIdx !== -1) {
        members.push(sectionXml.slice(startIdx, match.index));
        startIdx = -1;
      }
    }
  }
  return members;
}

export function parseDescribeAlarmsXml(xml = '') {
  const sectionMatch = String(xml).match(/<MetricAlarms>([\s\S]*?)<\/MetricAlarms>/);
  if (!sectionMatch) return [];
  return extractTopLevelMembers(sectionMatch[1]).map((block) => ({
    name: extractXmlTag(block, 'AlarmName'),
    description: extractXmlTag(block, 'AlarmDescription'),
    state: extractXmlTag(block, 'StateValue') || 'INSUFFICIENT_DATA',
    reason: extractXmlTag(block, 'StateReason'),
    updatedAt: extractXmlTag(block, 'StateUpdatedTimestamp'),
    metricName: extractXmlTag(block, 'MetricName'),
    namespace: extractXmlTag(block, 'Namespace'),
    threshold: Number(extractXmlTag(block, 'Threshold') || 0),
    comparisonOperator: extractXmlTag(block, 'ComparisonOperator'),
  }));
}

export function parseGetMetricStatisticsXml(xml = '') {
  const sectionMatch = String(xml).match(/<Datapoints>([\s\S]*?)<\/Datapoints>/);
  if (!sectionMatch) return [];
  return extractTopLevelMembers(sectionMatch[1])
    .map((block) => ({
      timestamp: extractXmlTag(block, 'Timestamp'),
      average: extractXmlTag(block, 'Average') ? Number(extractXmlTag(block, 'Average')) : null,
      maximum: extractXmlTag(block, 'Maximum') ? Number(extractXmlTag(block, 'Maximum')) : null,
      minimum: extractXmlTag(block, 'Minimum') ? Number(extractXmlTag(block, 'Minimum')) : null,
      sum: extractXmlTag(block, 'Sum') ? Number(extractXmlTag(block, 'Sum')) : null,
      unit: extractXmlTag(block, 'Unit'),
    }))
    .filter((d) => Boolean(d.timestamp))
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

async function queryCloudWatchApi({ credentials, paramsObj }) {
  const cwHost = `monitoring.${AWS_REGION}.amazonaws.com`;
  const params = new URLSearchParams(paramsObj);
  const body = params.toString();
  const headers = buildSigV4Headers({
    method: 'POST',
    host: cwHost,
    service: 'monitoring',
    region: AWS_REGION,
    body,
    credentials,
  });
  const res = await fetch(`https://${cwHost}/`, {
    method: 'POST',
    headers,
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`CloudWatch API HTTP ${res.status}`);
  return res.text();
}

async function fetchMetricSeries({ credentials, namespace, metricName, instanceId, stat = 'Average', hours = 6 }) {
  const end = new Date();
  const start = new Date(end.getTime() - hours * 3600 * 1000);
  const xml = await queryCloudWatchApi({
    credentials,
    paramsObj: {
      Action: 'GetMetricStatistics',
      Version: '2010-08-01',
      Namespace: namespace,
      MetricName: metricName,
      'Dimensions.member.1.Name': 'InstanceId',
      'Dimensions.member.1.Value': instanceId,
      StartTime: start.toISOString(),
      EndTime: end.toISOString(),
      Period: '300',
      'Statistics.member.1': stat,
    },
  });
  const key = stat.toLowerCase();
  return parseGetMetricStatisticsXml(xml).map((pt) => ({
    ts: pt.timestamp,
    value: pt[key] ?? pt.average ?? pt.maximum ?? pt.minimum ?? pt.sum ?? 0,
  }));
}

function collectTrafficAndContainers() {
  const run = (cmd) => {
    try {
      return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return '';
    }
  };

  const containers = run("docker stats --no-stream --format '{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}|{{.MemPerc}}|{{.NetIO}}'")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [name, cpuPct, memUsage, memPct, netIo] = line.split('|');
      return {
        name,
        cpuPct,
        memUsage,
        memPct,
        netIo,
        health: run(`docker inspect -f '{{.State.Health.Status}}' ${name}`) || 'unknown',
      };
    });

  const memParts = run("free -m | awk '/Mem:/ {print $2,$3,$7}'").split(/\s+/);
  const swapParts = run("free -m | awk '/Swap:/ {print $2,$3,$4}'").split(/\s+/);
  const diskParts = run("df -h / | awk 'NR==2 {print $2,$3,$4,$5}'").split(/\s+/);

  const traffic24h = { total: 0, s2xx: 0, s3xx: 0, s404: 0, s429: 0, s5xx: 0 };
  const rateLimitIps = new Map();
  if (fs.existsSync(AUDIT_LOG_PATH)) {
    const cutoffSec = Date.now() / 1000 - 24 * 3600;
    const lines = fs.readFileSync(AUDIT_LOG_PATH, 'utf8').split(/\r?\n/).slice(-35000);
    for (const line of lines) {
      if (!line.includes('|')) continue;
      const parts = line.split('|');
      const ip = (parts[0] || '').trim();
      const status = Number(parts[1] || 0);
      const ts = Number(parts[5] || 0);
      if (ts && ts < cutoffSec) continue;
      traffic24h.total += 1;
      if (status >= 200 && status < 300) traffic24h.s2xx += 1;
      else if (status >= 300 && status < 400) traffic24h.s3xx += 1;
      else if (status === 404) traffic24h.s404 += 1;
      else if (status === 429) {
        traffic24h.s429 += 1;
        if (ip) rateLimitIps.set(ip, (rateLimitIps.get(ip) || 0) + 1);
      } else if (status >= 500) traffic24h.s5xx += 1;
    }
  }

  const topRateLimitedIps = [...rateLimitIps.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([ip, hits]) => ({ ip, hits }));

  const recentErrors = fs.existsSync(ERROR_LOG_PATH)
    ? fs
        .readFileSync(ERROR_LOG_PATH, 'utf8')
        .split(/\r?\n/)
        .filter((l) => /\[(error|crit|alert|emerg|warn)\]/i.test(l))
        .slice(-20)
        .reverse()
    : [];

  return {
    uptimeSeconds: Math.round(os.uptime()),
    memoryMb: {
      total: Number(memParts[0] || 0),
      used: Number(memParts[1] || 0),
      available: Number(memParts[2] || 0),
    },
    swapMb: {
      total: Number(swapParts[0] || 0),
      used: Number(swapParts[1] || 0),
      free: Number(swapParts[2] || 0),
    },
    disk: {
      size: diskParts[0] || '29G',
      used: diskParts[1] || '0',
      avail: diskParts[2] || '0',
      usedPct: Number(String(diskParts[3] || '0').replace('%', '')) || 0,
    },
    containers,
    traffic24h,
    topRateLimitedIps,
    recentLocalErrors: recentErrors,
  };
}

async function fetchRecentCloudWatchLogs({ credentials, instanceId }) {
  try {
    const logsHost = `logs.${AWS_REGION}.amazonaws.com`;
    const body = JSON.stringify({
      logGroupName: LOG_GROUP,
      logStreamName: `${instanceId}-nginx-errors`,
      limit: 25,
      startFromHead: false,
    });
    const headers = buildSigV4Headers({
      method: 'POST',
      host: logsHost,
      service: 'logs',
      region: AWS_REGION,
      body,
      credentials,
      targetHeader: 'Logs_20140328.GetLogEvents',
      contentType: 'application/x-amz-json-1.1',
    });
    const res = await fetch(`https://${logsHost}/`, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.events || [])
      .map((e) => ({ ts: new Date(e.timestamp).toISOString(), message: e.message }))
      .reverse();
  } catch {
    return [];
  }
}

async function uploadSnapshotToR2(snapshot) {
  const endpoint = process.env.R2_S3_ENDPOINT;
  const bucket = process.env.R2_BUCKET_NAME;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return { uploaded: false, reason: 'R2 credentials not set' };
  }

  const cleanEndpoint = String(endpoint).replace(/\/+$/, '');
  const urlObj = new URL(`${cleanEndpoint}/${bucket}/telemetry/ec2-cloudwatch-snapshot.json`);
  const body = JSON.stringify(snapshot);
  const headers = buildSigV4Headers({
    method: 'PUT',
    host: urlObj.host,
    path: urlObj.pathname,
    service: 's3',
    region: 'auto',
    body,
    credentials: { AccessKeyId: accessKeyId, SecretAccessKey: secretAccessKey },
    contentType: 'application/json',
    includeContentSha256: true,
  });

  const res = await fetch(urlObj.toString(), {
    method: 'PUT',
    headers,
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`R2 snapshot upload failed HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }
  return { uploaded: true, key: 'telemetry/ec2-cloudwatch-snapshot.json', bytes: body.length };
}

async function buildAndPublishSnapshot({ credentials, instanceId, telemetry }) {
  const [
    alarmsXml,
    cpuSeries,
    creditsSeries,
    memSeries,
    diskSeries,
    netOutSeries,
    rateLimitSeries,
    err5xxSeries,
    cwLogs,
  ] = await Promise.all([
    queryCloudWatchApi({
      credentials,
      paramsObj: { Action: 'DescribeAlarms', Version: '2010-08-01', MaxRecords: '50' },
    }).catch(() => ''),
    fetchMetricSeries({ credentials, namespace: 'AWS/EC2', metricName: 'CPUUtilization', instanceId, stat: 'Average', hours: 6 }).catch(() => []),
    fetchMetricSeries({ credentials, namespace: 'AWS/EC2', metricName: 'CPUCreditBalance', instanceId, stat: 'Average', hours: 6 }).catch(() => []),
    fetchMetricSeries({ credentials, namespace: NAMESPACE, metricName: 'MemoryUsedPct', instanceId, stat: 'Average', hours: 6 }).catch(() => []),
    fetchMetricSeries({ credentials, namespace: NAMESPACE, metricName: 'DiskUsedPct', instanceId, stat: 'Maximum', hours: 6 }).catch(() => []),
    fetchMetricSeries({ credentials, namespace: 'AWS/EC2', metricName: 'NetworkOut', instanceId, stat: 'Sum', hours: 6 }).catch(() => []),
    fetchMetricSeries({ credentials, namespace: NAMESPACE, metricName: 'RateLimit429Count', instanceId, stat: 'Maximum', hours: 6 }).catch(() => []),
    fetchMetricSeries({ credentials, namespace: NAMESPACE, metricName: 'Http5xxCount', instanceId, stat: 'Maximum', hours: 6 }).catch(() => []),
    fetchRecentCloudWatchLogs({ credentials, instanceId }),
  ]);

  const alarms = parseDescribeAlarmsXml(alarmsXml);
  const hostDetails = collectTrafficAndContainers();
  const okCount = alarms.filter((a) => a.state === 'OK').length;
  const alarmCount = alarms.filter((a) => a.state === 'ALARM').length;

  const snapshot = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    region: AWS_REGION,
    instance: {
      instanceId,
      instanceType: 't4g.micro',
      architecture: 'ARM64 (Graviton2)',
      publicIp: '54.66.238.47',
      domain: 'www.magnevents.in',
      ebsVolume: 'vol-0ddc035002ec7201f (30 GiB gp3)',
      uptimeSeconds: hostDetails.uptimeSeconds,
      estimatedMonthlyUsd: 14.27,
    },
    current: {
      ...telemetry,
      cpuPct: cpuSeries.length ? Number(cpuSeries[cpuSeries.length - 1].value.toFixed(2)) : null,
      cpuCredits: creditsSeries.length ? Number(creditsSeries[creditsSeries.length - 1].value.toFixed(2)) : null,
      rateLimitMaxPerHour: Number(process.env.IP_RATE_LIMIT_MAX_PER_HOUR || 50),
    },
    resources: {
      memoryMb: hostDetails.memoryMb,
      swapMb: hostDetails.swapMb,
      disk: hostDetails.disk,
      containers: hostDetails.containers,
    },
    alarmSummary: {
      total: alarms.length,
      ok: okCount,
      alarm: alarmCount,
      insufficientData: alarms.length - okCount - alarmCount,
    },
    alarms,
    series: {
      cpuPct: cpuSeries.slice(-48),
      cpuCredits: creditsSeries.slice(-48),
      memoryUsedPct: memSeries.slice(-48),
      diskUsedPct: diskSeries.slice(-48),
      networkOutMb: netOutSeries.slice(-48).map((p) => ({ ts: p.ts, value: Number((p.value / (1024 * 1024)).toFixed(2)) })),
      rateLimit429Count: rateLimitSeries.slice(-48),
      http5xxCount: err5xxSeries.slice(-48),
    },
    traffic24h: hostDetails.traffic24h,
    topRateLimitedIps: hostDetails.topRateLimitedIps,
    cloudwatchLogs: cwLogs.length ? cwLogs : hostDetails.recentLocalErrors.map((message) => ({ ts: null, message })),
  };

  try {
    fs.writeFileSync('/tmp/magnevents-cloudwatch-snapshot.json', JSON.stringify(snapshot));
  } catch {}

  const r2Result = await uploadSnapshotToR2(snapshot).catch((err) => ({ uploaded: false, error: err.message }));
  return { r2Result, alarmSummary: snapshot.alarmSummary };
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
  const snapshotResult = await buildAndPublishSnapshot({ credentials, instanceId, telemetry });
  if (!process.argv.includes('--quiet')) {
    console.log(JSON.stringify({ ok: true, instanceId, namespace: NAMESPACE, telemetry, logsPushed: logResult.pushed, snapshot: snapshotResult }));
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
