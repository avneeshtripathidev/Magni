import fs from 'node:fs';
import path from 'node:path';
import { generateAllSitemaps } from '../lib/seo/sitemapBuilder.js';

const cwd = process.cwd();
const projectRoot = fs.existsSync(path.join(cwd, 'app/constants/indianCities1063.js'))
  ? cwd
  : path.join(cwd, 'booking-platform-aws');

for (const envCandidate of [
  path.join(projectRoot, '.env.production'),
  path.join(projectRoot, '.env.local'),
  path.join(projectRoot, '.env'),
]) {
  if (!fs.existsSync(envCandidate)) continue;
  for (const line of fs.readFileSync(envCandidate, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
    }
  }
}

const baseUrl = (
  process.env.SITEMAP_BASE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://www.magnevents.in'
).replace(/\/+$/, '');
const summary = await generateAllSitemaps({ projectRoot, baseUrl });

console.log('\n============================================================');
console.log('[SUCCESS] Additive Sitemap Architecture Built');
console.log(`Preserved Existing Shards: ${summary.preservedShardCount} (${summary.totalPreservedUrls} URLs)`);
console.log(`New Additive Shards:       ${summary.additiveShardCount} (${summary.totalAdditiveUrls} URLs)`);
console.log(`Eligible City Pages:       ${summary.eligibleCitiesCount} / ${summary.totalCitiesInRegistry}`);
console.log(`States / Categories / Artists: ${summary.statesCount} / ${summary.categoriesCount} / ${summary.artistsCount}`);
console.log(`Location x Category Combos:    ${summary.locationCategoriesCount}`);
console.log('============================================================\n');
