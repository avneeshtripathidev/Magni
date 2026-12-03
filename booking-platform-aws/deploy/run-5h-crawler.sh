#!/usr/bin/env bash
# ==============================================================================
# Magnevents AWS EC2 5-Hour Crawler & SEO Index Sync Runner
# Cron schedule (UTC): 0 */5 * * *
# 1. Syncs verified Googlebot/Bingbot CIDR ranges + Nginx crawler telemetry
# 2. Triggers authenticated /api/internal/seo-crawler (generate_sitemap + audit)
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${PROJECT_DIR}/.env.production"

if [ ! -f "${ENV_FILE}" ]; then
  echo "ERROR: Missing ${ENV_FILE}" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
. "${ENV_FILE}"
set +a

SITE_HOST="$(node -e "try{console.log(new URL(process.env.NEXT_PUBLIC_SITE_URL||'https://www.magnevents.in').host)}catch{console.log('www.magnevents.in')}")"
ADMIN_BEARER="${SEO_ADMIN_SECRET:-${CRON_SECRET:-${SEO_ADMIN_PASSWORD:-}}}"

cd "${PROJECT_DIR}"

echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] [5h-crawler] Syncing verified crawler IP ranges..."
timeout 90 node "${PROJECT_DIR}/scripts/sync-verified-crawlers.mjs" --quiet || true

if command -v docker >/dev/null 2>&1 && docker exec magnevents-nginx nginx -t >/dev/null 2>&1; then
  docker exec magnevents-nginx nginx -s reload >/dev/null 2>&1 || true
fi

if [ -z "${ADMIN_BEARER}" ]; then
  echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] [5h-crawler] WARNING: No SEO_ADMIN_SECRET/CRON_SECRET configured; skipping SEO audit trigger." >&2
  exit 0
fi

RESPONSE="$(
  curl -sk --max-time 60 -w "\n%{http_code}" \
    -X POST "https://127.0.0.1/api/internal/seo-crawler" \
    -H "Host: ${SITE_HOST}" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${ADMIN_BEARER}" \
    -d '{"action":"generate_sitemap"}'
)"

HTTP_CODE="$(echo "${RESPONSE}" | tail -n 1)"
BODY="$(echo "${RESPONSE}" | sed '$d')"

SUMMARY="$(node -e "try{const d=JSON.parse(process.argv[1]);const o=d.audit?.overview||{};console.log('ok='+(d.success===true)+' urls='+(o.totalGeneratedSitemapUrls??d.generation?.totalUrlCount??'?')+' cities='+(o.totalEligibleCityPages??'?')+' sitemap='+(o.sitemapValidationStatus??'?')+' robots='+(o.robotsValidationStatus??'?'))}catch{console.log('raw='+String(process.argv[1]).slice(0,180))}" "${BODY}")"
echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] [5h-crawler] HTTP=${HTTP_CODE} host=${SITE_HOST} ${SUMMARY}"

if [ "${HTTP_CODE}" != "200" ]; then
  exit 1
fi
