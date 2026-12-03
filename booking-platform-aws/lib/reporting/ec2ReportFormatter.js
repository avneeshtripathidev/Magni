export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildEc2ReportEmailHtml(payload = {}) {
  const periodHours = Number(payload.periodHours || 5);
  const generatedIst =
    payload.generatedIst || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const host = payload.host || {};
  const containers = Array.isArray(payload.containers) ? payload.containers : [];
  const traffic = payload.traffic || {};
  const topPaths = Array.isArray(payload.topPaths) ? payload.topPaths : [];
  const topAgents = Array.isArray(payload.topAgents) ? payload.topAgents : [];
  const top404s = Array.isArray(payload.top404s) ? payload.top404s : [];
  const topIps = Array.isArray(payload.topIps) ? payload.topIps : [];
  const recentErrors = Array.isArray(payload.recentErrors) ? payload.recentErrors : [];

  const status5xx = Number(traffic.status5xx || 0);
  const memUsedPct = Number(host.memUsedPct || 0);
  const diskUsedPct = Number(host.diskUsedPct || 0);
  const isAttention =
    status5xx > 10 ||
    memUsedPct >= 90 ||
    diskUsedPct >= 85 ||
    containers.some((c) => c.health && c.health !== 'healthy');

  const statusBadgeBg = isAttention ? '#fef2f2' : '#ecfdf5';
  const statusBadgeColor = isAttention ? '#b91c1c' : '#047857';
  const statusLabel = isAttention ? 'ATTENTION NEEDED' : 'HEALTHY &amp; STABLE';

  const renderRows = (items, cols, emptyText) => {
    if (!items || items.length === 0) {
      return `<tr><td colspan="${cols.length}" style="padding:10px 12px;color:#64748b;font-size:12px;">${escapeHtml(
        emptyText
      )}</td></tr>`;
    }
    return items
      .map(
        (item) =>
          `<tr style="border-bottom:1px solid #e2e8f0;">${cols
            .map(
              (c) =>
                `<td style="padding:7px 12px;font-size:12px;color:#1e293b;word-break:break-word;">${escapeHtml(
                  item[c.key] ?? '-'
                )}</td>`
            )
            .join('')}</tr>`
      )
      .join('');
  };

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:760px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:14px;overflow:hidden;">
    <div style="background:#0f172a;color:#ffffff;padding:22px 26px;">
      <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#94a3b8;">Magnevents AWS EC2 Telemetry</div>
      <h1 style="margin:6px 0 4px;font-size:21px;font-weight:800;">5-Hour EC2 Health, Load &amp; Live Log Report</h1>
      <div style="font-size:12px;color:#cbd5e1;">Generated: ${escapeHtml(generatedIst)} IST · Window: Last ${periodHours} Hours · Host: ${escapeHtml(
        host.hostname || 'EC2'
      )}</div>
    </div>

    <div style="padding:20px 26px;">
      <div style="display:inline-block;padding:6px 12px;border-radius:999px;background:${statusBadgeBg};color:${statusBadgeColor};font-size:12px;font-weight:700;margin-bottom:16px;">
        System Status: ${statusLabel}
      </div>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">1. EC2 Compute, Memory, Swap &amp; Disk Load</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <tbody>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:8px 12px;font-size:12px;font-weight:600;background:#f8fafc;width:36%;">Uptime</td><td style="padding:8px 12px;font-size:12px;">${escapeHtml(host.uptime || 'N/A')}</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:8px 12px;font-size:12px;font-weight:600;background:#f8fafc;">Load Avg (1m / 5m / 15m)</td><td style="padding:8px 12px;font-size:12px;">${escapeHtml(host.loadAvg || 'N/A')} (${escapeHtml(host.vcpus || '?')} vCPUs · CPU Idle: ${escapeHtml(host.cpuIdlePct ?? '?')}%)</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:8px 12px;font-size:12px;font-weight:600;background:#f8fafc;">RAM Usage</td><td style="padding:8px 12px;font-size:12px;">${escapeHtml(host.memUsedMb || 0)} MiB / ${escapeHtml(host.memTotalMb || 0)} MiB (${escapeHtml(host.memUsedPct || 0)}% used · ${escapeHtml(host.memAvailMb || 0)} MiB available)</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:8px 12px;font-size:12px;font-weight:600;background:#f8fafc;">Swap Usage</td><td style="padding:8px 12px;font-size:12px;">${escapeHtml(host.swapUsedMb || 0)} MiB / ${escapeHtml(host.swapTotalMb || 0)} MiB</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:8px 12px;font-size:12px;font-weight:600;background:#f8fafc;">Root Disk (/)</td><td style="padding:8px 12px;font-size:12px;">${escapeHtml(host.diskUsed || 'N/A')} / ${escapeHtml(host.diskTotal || 'N/A')} (${escapeHtml(host.diskUsedPct || 0)}% used · ${escapeHtml(host.diskAvail || 'N/A')} free)</td></tr>
          <tr><td style="padding:8px 12px;font-size:12px;font-weight:600;background:#f8fafc;">SSL Certificate Expiry</td><td style="padding:8px 12px;font-size:12px;">${escapeHtml(host.sslDaysLeft ?? 'N/A')} days remaining (${escapeHtml(host.sslDomain || 'EC2 cert')})</td></tr>
        </tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">2. Docker Containers Health</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;text-align:left;"><th style="padding:8px 12px;font-size:11px;">Container</th><th style="padding:8px 12px;font-size:11px;">Health</th><th style="padding:8px 12px;font-size:11px;">CPU</th><th style="padding:8px 12px;font-size:11px;">Memory</th><th style="padding:8px 12px;font-size:11px;">Net I/O</th></tr></thead>
        <tbody>${renderRows(containers, [
          { key: 'name' },
          { key: 'health' },
          { key: 'cpu' },
          { key: 'mem' },
          { key: 'netIo' },
        ], 'No container metrics recorded')}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">3. Traffic &amp; HTTP Status Breakdown (Last ${periodHours}h · ${escapeHtml(traffic.totalRequests ?? 0)} Requests)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <tbody>
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:8px 12px;font-size:12px;"><strong>200 OK:</strong> ${escapeHtml(traffic.status200 ?? 0)}</td>
            <td style="padding:8px 12px;font-size:12px;"><strong>301/308 Redirect:</strong> ${escapeHtml(traffic.status3xx ?? 0)}</td>
            <td style="padding:8px 12px;font-size:12px;"><strong>404 Not Found:</strong> ${escapeHtml(traffic.status404 ?? 0)}</td>
          </tr>
          <tr>
            <td style="padding:8px 12px;font-size:12px;"><strong>403 Blocked:</strong> ${escapeHtml(traffic.status403 ?? 0)}</td>
            <td style="padding:8px 12px;font-size:12px;"><strong>429 Throttled:</strong> ${escapeHtml(traffic.status429 ?? 0)}</td>
            <td style="padding:8px 12px;font-size:12px;"><strong>5xx Server Err:</strong> ${escapeHtml(traffic.status5xx ?? 0)}</td>
          </tr>
        </tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">4. Top Crawlers &amp; Visitors (Last ${periodHours}h)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;text-align:left;"><th style="padding:8px 12px;font-size:11px;width:80px;">Hits</th><th style="padding:8px 12px;font-size:11px;">User-Agent</th></tr></thead>
        <tbody>${renderRows(topAgents, [{ key: 'count' }, { key: 'value' }], 'No traffic recorded in this window')}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">5. Top Requested Routes (Last ${periodHours}h)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;text-align:left;"><th style="padding:8px 12px;font-size:11px;width:80px;">Hits</th><th style="padding:8px 12px;font-size:11px;">Path</th></tr></thead>
        <tbody>${renderRows(topPaths, [{ key: 'count' }, { key: 'value' }], 'No requests recorded in this window')}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">6. Top 404 URLs (Last ${periodHours}h)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;text-align:left;"><th style="padding:8px 12px;font-size:11px;width:80px;">Hits</th><th style="padding:8px 12px;font-size:11px;">Path</th></tr></thead>
        <tbody>${renderRows(top404s, [{ key: 'count' }, { key: 'value' }], 'Zero 404 responses in this window')}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">7. Top Client IPs (Last ${periodHours}h)</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;margin-bottom:20px;">
        <thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;text-align:left;"><th style="padding:8px 12px;font-size:11px;width:80px;">Hits</th><th style="padding:8px 12px;font-size:11px;">IP Address</th></tr></thead>
        <tbody>${renderRows(topIps, [{ key: 'count' }, { key: 'value' }], 'No IP data')}</tbody>
      </table>

      <h2 style="font-size:15px;margin:0 0 10px;color:#0f172a;">8. Recent Nginx Errors / Warnings</h2>
      <pre style="margin:0;padding:12px;background:#0f172a;color:#e2e8f0;border-radius:10px;font-size:11px;overflow-x:auto;white-space:pre-wrap;">${escapeHtml(
        recentErrors.length > 0 ? recentErrors.join('\n') : 'No recent Nginx errors.'
      )}</pre>
    </div>
  </div>
</body>
</html>`;
}
