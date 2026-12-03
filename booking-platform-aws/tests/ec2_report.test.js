import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { buildEc2TelemetryPayload } from '../scripts/build_ec2_5h_payload.mjs';
import { buildEc2ReportEmailHtml, escapeHtml } from '../lib/reporting/ec2ReportFormatter.js';

test('buildEc2TelemetryPayload filters trailing 5-hour Nginx audit logs and summarizes status codes & 404s', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mgv-ec2-report-'));
  try {
    const auditLogPath = path.join(tmpDir, 'bot_audit.log');
    const errorLogPath = path.join(tmpDir, 'error.log');
    const nowSec = 1796300000;

    fs.writeFileSync(
      auditLogPath,
      [
        `1.2.3.4|200|/old-excluded|Googlebot/2.1|en|${nowSec - 6 * 3600}`,
        `1.2.3.4|200|/artists/delhi?x=1|Googlebot/2.1|en-IN|${nowSec - 600}`,
        `5.6.7.8|404|/missing-page|curl/8.0|-|${nowSec - 300}`,
        `5.6.7.8|301|/robots.txt|Applebot/0.1|-|${nowSec - 100}`,
      ].join('\n'),
      'utf8'
    );

    fs.writeFileSync(
      errorLogPath,
      [
        '2026/12/03 11:00:00 [notice] signal process started',
        '2026/12/03 11:05:00 [error] sample warning for test',
      ].join('\n'),
      'utf8'
    );

    const payload = buildEc2TelemetryPayload({
      auditLogPath,
      errorLogPath,
      nowSec,
      periodHours: 5,
      skipSystemCommands: true,
    });

    assert.equal(payload.periodHours, 5);
    assert.equal(payload.traffic.totalRequests, 3);
    assert.equal(payload.traffic.status200, 1);
    assert.equal(payload.traffic.status404, 1);
    assert.equal(payload.traffic.status3xx, 1);
    assert.equal(payload.topPaths[0].count, 1);
    assert.equal(payload.top404s[0].value, '/missing-page');
    assert.equal(payload.recentErrors.length, 1);

    const html = buildEc2ReportEmailHtml({
      ...payload,
      host: { ...payload.host, memUsedPct: 45, diskUsedPct: 29, sslDaysLeft: 89 },
    });
    assert.ok(html.includes('5-Hour EC2 Health, Load &amp; Live Log Report'));
    assert.ok(html.includes('HEALTHY &amp; STABLE'));
    assert.ok(html.includes('/missing-page'));
    assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
