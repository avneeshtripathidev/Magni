#!/usr/bin/env bash
# ==============================================================================
# Magnevents AWS EC2 5-Hour Health, Load & Live Nginx Log Email Reporter
# Cron schedule (UTC): 0 */5 * * *
# Collects real host compute metrics + trailing 5-hour Nginx/bot telemetry and
# posts to local Next.js /api/cron/ec2-health-report (emails EC2_REPORT_EMAIL).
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

if [ -z "${CRON_SECRET:-}" ]; then
  echo "ERROR: CRON_SECRET missing in ${ENV_FILE}" >&2
  exit 1
fi

PAYLOAD_JSON="$(node "${PROJECT_DIR}/scripts/build_ec2_5h_payload.mjs")"
if [ -z "${PAYLOAD_JSON}" ]; then
  echo "ERROR: Empty telemetry payload generated" >&2
  exit 1
fi

SITE_HOST="$(node -e "try{console.log(new URL(process.env.NEXT_PUBLIC_SITE_URL||'https://www.magnevents.in').host)}catch{console.log('www.magnevents.in')}")"

RESPONSE="$(
  curl -sk --max-time 30 -w "\n%{http_code}" \
    -X POST "https://127.0.0.1/api/cron/ec2-health-report" \
    -H "Host: ${SITE_HOST}" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${CRON_SECRET}" \
    -d "${PAYLOAD_JSON}"
)"

HTTP_CODE="$(echo "${RESPONSE}" | tail -n 1)"
BODY="$(echo "${RESPONSE}" | sed '$d')"

echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] HTTP=${HTTP_CODE} ${BODY}"
if [ "${HTTP_CODE}" != "200" ]; then
  exit 1
fi
