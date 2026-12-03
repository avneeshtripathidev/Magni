#!/usr/bin/env bash
# ==============================================================================
# Magnevents EC2 Health, Self-Healing & CloudWatch Telemetry Script
# Runs every 5 minutes (*/5 * * * *) via /etc/cron.d/magnevents
# - Records RAM, disk, container health, SSL expiry, 429/5xx counts
# - Auto-heals unhealthy/exited Docker containers & reclaims excess disk space
# - Pushes custom metrics & error logs to AWS CloudWatch
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${PROJECT_DIR}/.env.production"
TIMESTAMP="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
AUDIT_LOG="/var/log/magnevents-nginx/bot_audit.log"

if [ -f "${ENV_FILE}" ]; then
  set -a
  # shellcheck disable=SC1090
  . "${ENV_FILE}"
  set +a
fi

CERT_FILE="/etc/letsencrypt/live/magnevents.in/fullchain.pem"
if [ ! -f "${CERT_FILE}" ] && [ -f "/etc/letsencrypt/live/www.magnevents.in/fullchain.pem" ]; then
  CERT_FILE="/etc/letsencrypt/live/www.magnevents.in/fullchain.pem"
fi

NEXTJS_STATE="$(docker inspect -f '{{.State.Health.Status}}' magnevents-nextjs 2>/dev/null || echo 'missing')"
NGINX_STATE="$(docker inspect -f '{{.State.Health.Status}}' magnevents-nginx 2>/dev/null || echo 'missing')"
HEALED="none"

# Automatic container self-healing if a service becomes unhealthy or exits
if [ "${NEXTJS_STATE}" = "unhealthy" ] || [ "${NEXTJS_STATE}" = "missing" ]; then
  if [ -f "${ENV_FILE}" ]; then
    cd "${PROJECT_DIR}" && docker compose --env-file "${ENV_FILE}" up -d --no-build nextjs >/dev/null 2>&1 || docker restart magnevents-nextjs >/dev/null 2>&1 || true
    HEALED="restarted_nextjs"
  fi
fi

if [ "${NGINX_STATE}" = "unhealthy" ] || [ "${NGINX_STATE}" = "missing" ]; then
  if [ -f "${ENV_FILE}" ]; then
    cd "${PROJECT_DIR}" && docker compose --env-file "${ENV_FILE}" up -d --no-build nginx >/dev/null 2>&1 || docker restart magnevents-nginx >/dev/null 2>&1 || true
    HEALED="${HEALED},restarted_nginx"
  fi
fi

MEM_USED_PCT="$(free | awk '/Mem:/ {printf("%.1f", $3/$2 * 100)}')"
DISK_USED_PCT="$(df -P / | awk 'NR==2 {gsub("%","",$5); print $5}')"

# Automatic disk pressure relief (>= 85% disk) without pruning :rollback image
if [ "${DISK_USED_PCT}" -ge 85 ] 2>/dev/null; then
  docker image prune -f >/dev/null 2>&1 || true
  docker builder prune -f --filter "until=24h" >/dev/null 2>&1 || true
  HEALED="${HEALED},disk_pruned"
fi

SSL_DAYS_LEFT="-1"
if [ -f "${CERT_FILE}" ] && command -v openssl >/dev/null 2>&1; then
  EXPIRY_EPOCH="$(date -d "$(openssl x509 -enddate -noout -in "${CERT_FILE}" | cut -d= -f2)" +%s 2>/dev/null || echo 0)"
  NOW_EPOCH="$(date +%s)"
  if [ "${EXPIRY_EPOCH}" -gt 0 ]; then
    SSL_DAYS_LEFT="$(( (EXPIRY_EPOCH - NOW_EPOCH) / 86400 ))"
  fi
fi

RATE_429=0
BLOCK_403=0
ERR_5XX=0
if [ -f "${AUDIT_LOG}" ]; then
  COUNTS="$(tail -n 2000 "${AUDIT_LOG}" | awk -F'|' '{if ($2=="429") r++; else if ($2=="403") b++; else if ($2 ~ /^5/) e++;} END{printf "%d %d %d", r+0, b+0, e+0}')"
  read -r RATE_429 BLOCK_403 ERR_5XX <<<"${COUNTS}"
fi

# Non-fatal push to AWS CloudWatch (Magnevents/EC2 + Nginx error logs)
CW_STATUS="skipped"
if command -v node >/dev/null 2>&1 && [ -f "${PROJECT_DIR}/scripts/push_cloudwatch_metrics.mjs" ]; then
  if timeout 20 node "${PROJECT_DIR}/scripts/push_cloudwatch_metrics.mjs" --quiet >/dev/null 2>&1; then
    CW_STATUS="ok"
  else
    CW_STATUS="err"
  fi
fi

echo "{\"ts\":\"${TIMESTAMP}\",\"memUsedPct\":${MEM_USED_PCT},\"diskUsedPct\":${DISK_USED_PCT},\"nextjs\":\"${NEXTJS_STATE}\",\"nginx\":\"${NGINX_STATE}\",\"sslDaysLeft\":${SSL_DAYS_LEFT},\"recent429\":${RATE_429},\"recent403\":${BLOCK_403},\"recent5xx\":${ERR_5XX},\"healed\":\"${HEALED}\",\"cloudwatch\":\"${CW_STATUS}\"}"
