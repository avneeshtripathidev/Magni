#!/usr/bin/env bash
# ==============================================================================
# Magnevents Lightweight EC2 Health, Bot & SSL Telemetry Check
# Outputs single-line JSON log entries suitable for cron + logrotate.
# ==============================================================================
set -euo pipefail

TIMESTAMP="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
AUDIT_LOG="/var/log/magnevents-nginx/bot_audit.log"
CERT_FILE="/etc/letsencrypt/live/aws.magnevents.in/fullchain.pem"
if [ ! -f "${CERT_FILE}" ] && [ -f "/etc/letsencrypt/live/magnevents.in/fullchain.pem" ]; then
  CERT_FILE="/etc/letsencrypt/live/magnevents.in/fullchain.pem"
fi

MEM_USED_PCT="$(free | awk '/Mem:/ {printf("%.1f", $3/$2 * 100)}')"
DISK_USED_PCT="$(df -P / | awk 'NR==2 {gsub("%","",$5); print $5}')"
NEXTJS_STATE="$(docker inspect -f '{{.State.Health.Status}}' magnevents-nextjs 2>/dev/null || echo 'missing')"
NGINX_STATE="$(docker inspect -f '{{.State.Health.Status}}' magnevents-nginx 2>/dev/null || echo 'missing')"

SSL_DAYS_LEFT="-1"
if [ -f "${CERT_FILE}" ] && command -v openssl >/dev/null 2>&1; then
  EXPIRY_EPOCH="$(date -d "$(openssl x509 -enddate -noout -in "${CERT_FILE}" | cut -d= -f2)" +%s 2>/dev/null || echo 0)"
  NOW_EPOCH="$(date +%s)"
  if [ "${EXPIRY_EPOCH}" -gt 0 ]; then
    SSL_DAYS_LEFT="$(( (EXPIRY_EPOCH - NOW_EPOCH) / 86400 ))"
  fi
fi

# Count recent HTTP 429 / 403 / 5xx across trailing 2000 audit lines
RATE_429=0
BLOCK_403=0
ERR_5XX=0
if [ -f "${AUDIT_LOG}" ]; then
  COUNTS="$(tail -n 2000 "${AUDIT_LOG}" | awk -F'"status":' '{if (NF>1) {s=substr($2,1,3); if(s=="429") r++; else if(s=="403") b++; else if(s ~ /^5/) e++;}} END{printf "%d %d %d", r+0, b+0, e+0}')"
  read -r RATE_429 BLOCK_403 ERR_5XX <<<"${COUNTS}"
fi

echo "{\"ts\":\"${TIMESTAMP}\",\"memUsedPct\":${MEM_USED_PCT},\"diskUsedPct\":${DISK_USED_PCT},\"nextjs\":\"${NEXTJS_STATE}\",\"nginx\":\"${NGINX_STATE}\",\"sslDaysLeft\":${SSL_DAYS_LEFT},\"recent429\":${RATE_429},\"recent403\":${BLOCK_403},\"recent5xx\":${ERR_5XX}}"
