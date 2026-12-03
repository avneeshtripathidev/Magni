import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';

function run(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

export function buildEc2TelemetryPayload({
  auditLogPath = process.env.AUDIT_LOG_PATH || '/var/log/magnevents-nginx/bot_audit.log',
  errorLogPath = process.env.ERROR_LOG_PATH || '/var/log/magnevents-nginx/error.log',
  nowSec = Math.floor(Date.now() / 1000),
  periodHours = 5,
  skipSystemCommands = false,
} = {}) {
  const windowStart = nowSec - periodHours * 3600;

  let uptime = 'N/A';
  let loadAvg = os.loadavg().map((n) => n.toFixed(2)).join(', ');
  let vcpus = os.cpus().length;
  let cpuIdlePct = 'N/A';
  let memTotalMb = Math.round(os.totalmem() / (1024 * 1024));
  let memAvailMb = Math.round(os.freemem() / (1024 * 1024));
  let memUsedMb = Math.max(0, memTotalMb - memAvailMb);
  let memUsedPct = memTotalMb > 0 ? Number(((memUsedMb / memTotalMb) * 100).toFixed(1)) : 0;
  let swapTotalMb = 0;
  let swapUsedMb = 0;
  let diskTotal = 'N/A';
  let diskUsed = 'N/A';
  let diskAvail = 'N/A';
  let diskUsedPct = 0;
  let sslDaysLeft = 'N/A';
  let sslDomain = 'none';
  let containers = [];

  if (!skipSystemCommands) {
    uptime = run('uptime -p') || run('uptime') || uptime;
    cpuIdlePct = run("vmstat 1 2 | tail -n 1 | awk '{print $15}'") || cpuIdlePct;

    const freeMemParts = run("free -m | awk '/Mem:/ {print $2,$3,$7}'").split(/\s+/);
    if (freeMemParts.length >= 3 && Number(freeMemParts[0]) > 0) {
      memTotalMb = Number(freeMemParts[0]);
      memUsedMb = Number(freeMemParts[1]);
      memAvailMb = Number(freeMemParts[2]);
      memUsedPct = Number(((memUsedMb / memTotalMb) * 100).toFixed(1));
    }

    const freeSwapParts = run("free -m | awk '/Swap:/ {print $2,$3}'").split(/\s+/);
    if (freeSwapParts.length >= 2) {
      swapTotalMb = Number(freeSwapParts[0] || 0);
      swapUsedMb = Number(freeSwapParts[1] || 0);
    }

    const diskParts = run("df -h / | awk 'NR==2 {print $2,$3,$4,$5}'").split(/\s+/);
    if (diskParts.length >= 4) {
      diskTotal = diskParts[0] || 'N/A';
      diskUsed = diskParts[1] || 'N/A';
      diskAvail = diskParts[2] || 'N/A';
      diskUsedPct = Number(String(diskParts[3] || '0').replace('%', '')) || 0;
    }

    for (const candidate of ['magnevents.in', 'aws.magnevents.in']) {
      const certPath = `/etc/letsencrypt/live/${candidate}/fullchain.pem`;
      if (fs.existsSync(certPath)) {
        const endDateStr = run(`openssl x509 -enddate -noout -in "${certPath}" | cut -d= -f2`);
        const expMs = Date.parse(endDateStr);
        if (!Number.isNaN(expMs)) {
          sslDaysLeft = Math.floor((expMs - Date.now()) / 86400000);
          sslDomain = candidate;
          break;
        }
      }
    }

    const statsRaw = run("docker stats --no-stream --format '{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}|{{.NetIO}}'");
    containers = statsRaw
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [name, cpu, mem, netIo] = line.split('|');
        const health = run(`docker inspect -f '{{.State.Health.Status}}' "${name}"`) || 'running';
        return { name, health, cpu, mem, netIo };
      });
  }

  let totalRequests = 0;
  let status200 = 0;
  let status3xx = 0;
  let status404 = 0;
  let status403 = 0;
  let status429 = 0;
  let status5xx = 0;

  const pathCounts = new Map();
  const uaCounts = new Map();
  const notFoundCounts = new Map();
  const ipCounts = new Map();

  if (auditLogPath && fs.existsSync(auditLogPath)) {
    const lines = fs.readFileSync(auditLogPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      if (!line) continue;
      const parts = line.split('|');
      if (parts.length < 6) continue;
      const ts = parseFloat(parts[parts.length - 1]);
      if (!Number.isNaN(ts) && ts < windowStart) continue;

      const ip = (parts[0] || '').trim();
      const code = parseInt(parts[1], 10) || 0;
      const uri = (parts[2] || '').split('?')[0] || '/';
      const ua = parts.slice(3, parts.length - 2).join('|').trim() || '-';

      totalRequests += 1;
      if (code === 200 || code === 304) status200 += 1;
      else if (code >= 300 && code < 400) status3xx += 1;
      else if (code === 404) {
        status404 += 1;
        notFoundCounts.set(uri, (notFoundCounts.get(uri) || 0) + 1);
      } else if (code === 403) status403 += 1;
      else if (code === 429) status429 += 1;
      else if (code >= 500) status5xx += 1;

      pathCounts.set(uri, (pathCounts.get(uri) || 0) + 1);
      uaCounts.set(ua, (uaCounts.get(ua) || 0) + 1);
      if (ip) ipCounts.set(ip, (ipCounts.get(ip) || 0) + 1);
    }
  }

  const toTop = (map, limit) =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([value, count]) => ({ value, count }));

  let recentErrors = [];
  if (errorLogPath && fs.existsSync(errorLogPath)) {
    recentErrors = fs
      .readFileSync(errorLogPath, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l && !l.includes('[notice]'))
      .slice(-12);
  }

  return {
    periodHours,
    generatedIst: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    host: {
      hostname: os.hostname(),
      uptime,
      loadAvg,
      vcpus,
      cpuIdlePct,
      memTotalMb,
      memUsedMb,
      memAvailMb,
      memUsedPct,
      swapTotalMb,
      swapUsedMb,
      diskTotal,
      diskUsed,
      diskAvail,
      diskUsedPct,
      sslDaysLeft,
      sslDomain,
    },
    containers,
    traffic: {
      totalRequests,
      status200,
      status3xx,
      status404,
      status403,
      status429,
      status5xx,
    },
    topPaths: toTop(pathCounts, 15),
    topAgents: toTop(uaCounts, 15),
    top404s: toTop(notFoundCounts, 10),
    topIps: toTop(ipCounts, 10),
    recentErrors,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href
) {
  process.stdout.write(JSON.stringify(buildEc2TelemetryPayload()));
}
