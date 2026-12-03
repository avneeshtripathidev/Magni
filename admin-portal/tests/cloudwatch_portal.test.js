import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('Admin CloudWatch route, page, sidebar entry, and dashboard widget are wired cleanly', () => {
  const sidebar = fs.readFileSync(path.join(ROOT, 'src/components/dashboard/Sidebar.tsx'), 'utf8');
  const dash = fs.readFileSync(path.join(ROOT, 'src/app/dashboard/page.tsx'), 'utf8');
  const apiRoute = fs.readFileSync(path.join(ROOT, 'src/app/api/admin/cloudwatch/route.ts'), 'utf8');
  const page = fs.readFileSync(path.join(ROOT, 'src/app/dashboard/cloudwatch/page.tsx'), 'utf8');

  assert.match(sidebar, /href:\s*'\/dashboard\/cloudwatch'/);
  assert.match(sidebar, /AWS CloudWatch/);
  assert.match(dash, /\/api\/admin\/cloudwatch/);
  assert.match(dash, /href="\/dashboard\/cloudwatch"/);
  assert.match(apiRoute, /telemetry\/ec2-cloudwatch-snapshot\.json/);
  assert.match(apiRoute, /GetObjectCommand/);
  assert.match(page, /AWS CloudWatch Monitor/);
  assert.match(page, /AreaChart/);
});
