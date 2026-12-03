import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const PROJECT_ROOT = path.resolve(process.cwd());

function walkSourceFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(full));
    } else if (/\.(js|jsx|mjs|ts|tsx|sh)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('No hardcoded JWTs, Supabase URLs, API keys, or personal emails exist in source code', () => {
  const targets = [
    ...walkSourceFiles(path.join(PROJECT_ROOT, 'app')),
    ...walkSourceFiles(path.join(PROJECT_ROOT, 'lib')),
    ...walkSourceFiles(path.join(PROJECT_ROOT, 'scripts')),
    ...walkSourceFiles(path.join(PROJECT_ROOT, 'deploy')),
  ];

  const forbiddenPatterns = [
    { label: 'JWT token', regex: /eyJhbGciOi[A-Za-z0-9_-]{10,}/ },
    { label: 'Supabase project URL', regex: /https:\/\/[a-z0-9-]+\.supabase\.co/i },
    { label: 'Groq API key', regex: /\bgsk_[A-Za-z0-9]{15,}/ },
    { label: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{20,}/ },
    { label: 'Personal developer gmail hardcoded', regex: /avneesh\.tripathi\.dev@gmail\.com/i },
  ];

  const violations = [];
  for (const file of targets) {
    const content = fs.readFileSync(file, 'utf8');
    for (const rule of forbiddenPatterns) {
      if (rule.regex.test(content)) {
        violations.push(`${path.relative(PROJECT_ROOT, file)}: matched ${rule.label}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Hardcoded secrets/config found:\n${violations.join('\n')}`);
});

test('All server & cron env keys are documented in .env.example', () => {
  const envExample = fs.readFileSync(path.join(PROJECT_ROOT, '.env.example'), 'utf8');
  for (const requiredKey of [
    'NEXT_PUBLIC_SITE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_S3_ENDPOINT',
    'R2_BUCKET_NAME',
    'EMAIL_USER',
    'EMAIL_PASS',
    'EMAIL_FROM',
    'ADMIN_ALERT_EMAIL',
    'EC2_REPORT_EMAIL',
    'GROQ_API_KEY',
    'CRON_SECRET',
    'SEO_ADMIN_SECRET',
    'SEO_ADMIN_PASSWORD',
    'ENABLE_IP_BLOCKING',
  ]) {
    assert.ok(envExample.includes(`${requiredKey}=`), `.env.example missing ${requiredKey}=`);
  }
});
