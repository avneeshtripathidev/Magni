import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';

export const CLOUDWATCH_SNAPSHOT_KEY = 'telemetry/ec2-cloudwatch-snapshot.json';

function createR2Client() {
  return new S3Client({
    region: 'auto',
    endpoint: process.env.R2_S3_ENDPOINT || '',
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    },
  });
}

export async function fetchLiveOriginProbe() {
  const targetUrl =
    (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '') + '/api/health';
  const started = performance.now();
  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    const latencyMs = Math.round(performance.now() - started);
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return {
      url: targetUrl,
      ok: res.ok,
      statusCode: res.status,
      latencyMs,
      checkedAt: new Date().toISOString(),
      upstream: body,
    };
  } catch (err: any) {
    return {
      url: targetUrl,
      ok: false,
      statusCode: 0,
      latencyMs: Math.round(performance.now() - started),
      checkedAt: new Date().toISOString(),
      error: err?.message || 'Probe failed',
    };
  }
}

export async function getCloudWatchTelemetry() {
  const bucket = process.env.R2_BUCKET_NAME || '';
  const hasR2 = Boolean(
    bucket &&
      process.env.R2_S3_ENDPOINT &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY
  );

  const [originProbe, snapshotResult] = await Promise.all([
    fetchLiveOriginProbe(),
    (async () => {
      if (!hasR2) {
        return { available: false, error: 'R2 storage credentials not configured.', snapshot: null };
      }
      try {
        const client = createR2Client();
        const res = await client.send(
          new GetObjectCommand({
            Bucket: bucket,
            Key: CLOUDWATCH_SNAPSHOT_KEY,
          })
        );
        const text = await res.Body?.transformToString('utf-8');
        if (!text) {
          return { available: false, error: 'Empty CloudWatch snapshot object.', snapshot: null };
        }
        return { available: true, error: null, snapshot: JSON.parse(text) };
      } catch (err: any) {
        return {
          available: false,
          error:
            err?.name === 'NoSuchKey'
              ? 'Waiting for first EC2 CloudWatch snapshot sync.'
              : err?.message || 'Failed to read CloudWatch snapshot',
          snapshot: null,
        };
      }
    })(),
  ]);

  return {
    ok: true,
    snapshotAvailable: snapshotResult.available,
    snapshotError: snapshotResult.error,
    snapshot: snapshotResult.snapshot,
    originProbe,
  };
}

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatIst(iso?: string | null): string {
  if (!iso) return 'N/A';
  try {
    return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  } catch {
    return String(iso);
  }
}

function formatUptimeSec(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return 'N/A';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`;
}

export function buildCloudWatchEmailReport(telemetry: Awaited<ReturnType<typeof getCloudWatchTelemetry>>) {
  const snap = telemetry.snapshot;
  const probe = telemetry.originProbe;
  const generatedIst = formatIst(snap?.generatedAt || probe?.checkedAt || new Date().toISOString());

  const alarmSummary = snap?.alarmSummary || { total: 0, ok: 0, alarm: 0, insufficientData: 0 };
  const hasAlarm = (alarmSummary.alarm || 0) > 0;
  const isHealthy = Boolean(probe?.ok) && !hasAlarm && (snap?.traffic24h?.s5xx ?? 0) <= 10;

  const cpuDisplay =
    snap?.current?.cpuPct != null ? `${snap.current.cpuPct}%` : snap?.current?.load1m != null ? `Load ${snap.current.load1m}` : 'N/A';
  const memPct = snap?.current?.memPct ?? 'N/A';
  const swapPct = snap?.current?.swapPct ?? 'N/A';
  const diskPct = snap?.resources?.disk?.usedPct ?? snap?.current?.diskPct ?? 'N/A';
  const totalReqs24h = snap?.traffic24h?.total ?? 0;
  const s429 = snap?.traffic24h?.s429 ?? 0;
  const s5xx = snap?.traffic24h?.s5xx ?? 0;

  const subject = `[Magnevents AWS CloudWatch] ${hasAlarm ? `${alarmSummary.alarm} ALARM` : 'ALL OK'} · Origin ${probe?.ok ? `${probe.statusCode} (${probe.latencyMs}ms)` : 'DOWN'} · CPU ${cpuDisplay} · RAM ${memPct}%`;

  const alarmsHtml = (snap?.alarms || []).length
    ? (snap.alarms as any[])
        .map(
          (a) => `<tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:7px 10px;font-size:12px;font-weight:700;">${escapeHtml(a.name)}</td>
            <td style="padding:7px 10px;font-size:12px;font-weight:700;color:${a.state === 'OK' ? '#047857' : a.state === 'ALARM' ? '#b91c1c' : '#b45309'};">${escapeHtml(a.state)}</td>
            <td style="padding:7px 10px;font-size:12px;">${escapeHtml(a.metricName)} (${escapeHtml(a.comparisonOperator)} ${escapeHtml(a.threshold)})</td>
            <td style="padding:7px 10px;font-size:11px;color:#475569;">${escapeHtml(a.reason)}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="4" style="padding:10px;font-size:12px;color:#64748b;">${escapeHtml(telemetry.snapshotError || 'No CloudWatch alarms data in latest snapshot.')}</td></tr>`;

  const containersHtml = (snap?.resources?.containers || []).length
    ? (snap.resources.containers as any[])
        .map(
          (c) => `<tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:7px 10px;font-size:12px;font-weight:700;">${escapeHtml(c.name)}</td>
            <td style="padding:7px 10px;font-size:12px;color:${c.health === 'healthy' ? '#047857' : '#b91c1c'};font-weight:700;">${escapeHtml(c.health)}</td>
            <td style="padding:7px 10px;font-size:12px;">${escapeHtml(c.cpuPct)}</td>
            <td style="padding:7px 10px;font-size:12px;">${escapeHtml(c.memUsage)} (${escapeHtml(c.memPct)})</td>
            <td style="padding:7px 10px;font-size:12px;">${escapeHtml(c.netIo)}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="5" style="padding:10px;font-size:12px;color:#64748b;">No container stats recorded.</td></tr>`;

  const rateLimitedIpsHtml = (snap?.topRateLimitedIps || []).length
    ? (snap.topRateLimitedIps as any[])
        .slice(0, 12)
        .map(
          (r) => `<tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:6px 10px;font-family:monospace;font-size:12px;">${escapeHtml(r.ip)}</td>
            <td style="padding:6px 10px;font-size:12px;font-weight:700;color:#b45309;">${escapeHtml(r.hits)} × 429</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="2" style="padding:10px;font-size:12px;color:#64748b;">No IPs throttled in trailing 24h.</td></tr>`;

  const logsHtml = (snap?.cloudwatchLogs || []).length
    ? (snap.cloudwatchLogs as any[])
        .slice(0, 15)
        .map(
          (l) => `<div style="border-bottom:1px solid #1e293b;padding:5px 0;font-family:monospace;font-size:11px;color:#e2e8f0;">
            ${l.ts ? `<span style="color:#38bdf8;">[${escapeHtml(formatIst(l.ts))}]</span> ` : ''}${escapeHtml(l.message)}
          </div>`
        )
        .join('')
    : `<div style="font-family:monospace;font-size:12px;color:#34d399;">No recent errors in /magnevents/ec2/nginx-errors.</div>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:780px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:14px;overflow:hidden;">
    <div style="background:#0f172a;color:#ffffff;padding:22px 26px;">
      <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#94a3b8;">Magnevents Admin Panel · On-Demand Telemetry</div>
      <h1 style="margin:6px 0 4px;font-size:21px;font-weight:800;">AWS CloudWatch &amp; EC2 Live Status Report</h1>
      <div style="font-size:12px;color:#cbd5e1;">
        Snapshot: ${escapeHtml(generatedIst)} IST · Instance: ${escapeHtml(snap?.instance?.instanceId || 'EC2')} (${escapeHtml(snap?.instance?.instanceType || 't4g.micro')}) · IP: ${escapeHtml(snap?.instance?.publicIp || '54.66.238.47')}
      </div>
    </div>

    <div style="padding:20px 26px;">
      <div style="display:inline-block;padding:6px 12px;border-radius:999px;background:${isHealthy ? '#ecfdf5' : '#fef2f2'};color:${isHealthy ? '#047857' : '#b91c1c'};font-size:12px;font-weight:700;margin-bottom:16px;">
        Status: ${isHealthy ? 'HEALTHY &amp; STABLE' : hasAlarm ? `${escapeHtml(alarmSummary.alarm)} CLOUDWATCH ALARM(S) ACTIVE` : 'ATTENTION NEEDED'}
      </div>

      <h2 style="font-size:15px;margin:0 0 8px;">1. Live Origin Probe &amp; Resource Telemetry</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:18px;">
        <tbody>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:7px 10px;font-size:12px;font-weight:600;background:#f8fafc;width:36%;">Origin Health (${escapeHtml(probe?.url)})</td><td style="padding:7px 10px;font-size:12px;">${probe?.ok ? `UP (${probe.statusCode}) in ${probe.latencyMs}ms` : `DOWN (${escapeHtml(probe?.error || probe?.statusCode)})`}</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:7px 10px;font-size:12px;font-weight:600;background:#f8fafc;">CPU Utilization / Load / Credits</td><td style="padding:7px 10px;font-size:12px;">${escapeHtml(cpuDisplay)} · 1m Load: ${escapeHtml(snap?.current?.load1m ?? 'N/A')} · Credits: ${escapeHtml(snap?.current?.cpuCredits ?? 'N/A')}</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:7px 10px;font-size:12px;font-weight:600;background:#f8fafc;">RAM &amp; Swap</td><td style="padding:7px 10px;font-size:12px;">RAM ${escapeHtml(memPct)}% (${escapeHtml(snap?.resources?.memoryMb?.used ?? '?')} / ${escapeHtml(snap?.resources?.memoryMb?.total ?? '?')} MiB) · Swap ${escapeHtml(swapPct)}%</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:7px 10px;font-size:12px;font-weight:600;background:#f8fafc;">Disk, SSL &amp; Uptime</td><td style="padding:7px 10px;font-size:12px;">Disk ${escapeHtml(diskPct)}% (${escapeHtml(snap?.resources?.disk?.used ?? '?')} / ${escapeHtml(snap?.resources?.disk?.size ?? '?')}) · SSL ${escapeHtml(snap?.current?.sslDaysLeft ?? '?')}d left · Uptime ${escapeHtml(formatUptimeSec(snap?.instance?.uptimeSeconds))}</td></tr>
          <tr><td style="padding:7px 10px;font-size:12px;font-weight:600;background:#f8fafc;">24h Requests &amp; Rate Limits</td><td style="padding:7px 10px;font-size:12px;">Total: ${escapeHtml(totalReqs24h.toLocaleString())} · 2xx: ${escapeHtml((snap?.traffic24h?.s2xx ?? 0).toLocaleString())} · 429 Throttled: ${escapeHtml(s429)} · 5xx: ${escapeHtml(s5xx)} (Default cap: ${escapeHtml(snap?.current?.rateLimitMaxPerHour ?? 50)}/hr)</td></tr>
        </tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 8px;">2. CloudWatch Alarms (${escapeHtml(alarmSummary.ok)} OK / ${escapeHtml(alarmSummary.alarm)} Alarm / ${escapeHtml(alarmSummary.total)} Total)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:18px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #cbd5e1;text-align:left;"><th style="padding:7px 10px;font-size:11px;">Alarm</th><th style="padding:7px 10px;font-size:11px;">State</th><th style="padding:7px 10px;font-size:11px;">Rule</th><th style="padding:7px 10px;font-size:11px;">Reason</th></tr></thead>
        <tbody>${alarmsHtml}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 8px;">3. Docker Containers</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:18px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #cbd5e1;text-align:left;"><th style="padding:7px 10px;font-size:11px;">Container</th><th style="padding:7px 10px;font-size:11px;">Health</th><th style="padding:7px 10px;font-size:11px;">CPU</th><th style="padding:7px 10px;font-size:11px;">Memory</th><th style="padding:7px 10px;font-size:11px;">Net I/O</th></tr></thead>
        <tbody>${containersHtml}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 8px;">4. Top Rate-Limited IPs (24h)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:18px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #cbd5e1;text-align:left;"><th style="padding:7px 10px;font-size:11px;">Client IP</th><th style="padding:7px 10px;font-size:11px;">Throttled Requests</th></tr></thead>
        <tbody>${rateLimitedIpsHtml}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 8px;">5. Recent CloudWatch Nginx Errors (/magnevents/ec2/nginx-errors)</h2>
      <div style="background:#0f172a;padding:12px 14px;border-radius:10px;overflow-x:auto;">${logsHtml}</div>
    </div>
  </div>
</body>
</html>`;

  const text = [
    `Magnevents AWS CloudWatch Telemetry (${generatedIst} IST)`,
    `Origin Health: ${probe?.ok ? `UP ${probe.statusCode} (${probe.latencyMs}ms)` : `DOWN (${probe?.error || probe?.statusCode})`}`,
    `Instance: ${snap?.instance?.instanceId || 'EC2'} (${snap?.instance?.publicIp || '54.66.238.47'})`,
    `CPU: ${cpuDisplay} | Load1m: ${snap?.current?.load1m ?? 'N/A'} | RAM: ${memPct}% | Disk: ${diskPct}% | SSL: ${snap?.current?.sslDaysLeft ?? '?'}d left`,
    `24h Traffic: ${totalReqs24h} total, ${s429} throttled (429), ${s5xx} errors (5xx)`,
    `Alarms: ${alarmSummary.ok}/${alarmSummary.total} OK, ${alarmSummary.alarm} ALARM`,
  ].join('\n');

  return { subject, html, text };
}
