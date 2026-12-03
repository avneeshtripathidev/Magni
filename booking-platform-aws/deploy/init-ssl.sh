#!/usr/bin/env bash
# ==============================================================================
# Let's Encrypt SSL Bootstrap & Verification Script for Magnevents
# Usage: sudo ./deploy/init-ssl.sh [email] [domain_csv] [--force]
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
EMAIL="${1:-founder@magnevents.in}"
DOMAIN_CSV="${2:-magnevents.in,www.magnevents.in}"
FORCE_FLAG="${3:-}"
IFS=',' read -r -a RAW_DOMAINS <<< "${DOMAIN_CSV}"
DOMAINS=()
for d in "${RAW_DOMAINS[@]}"; do
  DOMAINS+=(-d "$d")
done
PRIMARY_DOMAIN="${RAW_DOMAINS[0]}"
WEBROOT="/var/www/certbot"
CONF_DIR="${PROJECT_DIR}/nginx/conf.d"
ACTIVE_CONF="${CONF_DIR}/default.conf"
BOOTSTRAP_CONF="${CONF_DIR}/default.bootstrap.conf.template"
SSL_TEMPLATE_CONF="${CONF_DIR}/default.ssl.conf.template"
SSL_BACKUP_CONF="${CONF_DIR}/.default.ssl.conf.bak"
ENV_FILE="${PROJECT_DIR}/.env.production"

if [ ! -f "${ENV_FILE}" ]; then
  echo "ERROR: ${ENV_FILE} not found. Create it from .env.example first."
  exit 1
fi

echo "Checking DNS resolution for ${PRIMARY_DOMAIN} before requesting Let's Encrypt certificate..."
EC2_IP="$(curl -fsS -m 5 https://checkip.amazonaws.com 2>/dev/null || true)"
DOMAIN_IP="$(getent ahostsv4 "${PRIMARY_DOMAIN}" | awk 'NR==1{print $1}' || true)"

if [ -n "${EC2_IP}" ] && [ -n "${DOMAIN_IP}" ] && [ "${EC2_IP}" != "${DOMAIN_IP}" ] && [ "${FORCE_FLAG}" != "--force" ]; then
  echo "ERROR: ${PRIMARY_DOMAIN} currently resolves to '${DOMAIN_IP}', but this EC2 public IP is '${EC2_IP}'."
  echo "Update your DNS A record first to avoid Let's Encrypt rate limits, or pass --force to override."
  exit 1
fi

mkdir -p "${WEBROOT}"
cd "${PROJECT_DIR}"

# Restore HTTPS config on failure
cleanup() {
  if [ -f "${SSL_BACKUP_CONF}" ]; then
    mv -f "${SSL_BACKUP_CONF}" "${ACTIVE_CONF}"
  fi
}
trap cleanup EXIT

echo "[1/4] Starting Nginx with HTTP-only bootstrap config for ACME challenge..."
if [ -f "${SSL_TEMPLATE_CONF}" ]; then
  cp "${SSL_TEMPLATE_CONF}" "${SSL_BACKUP_CONF}"
else
  cp "${ACTIVE_CONF}" "${SSL_BACKUP_CONF}"
fi
cp "${BOOTSTRAP_CONF}" "${ACTIVE_CONF}"

docker compose --env-file "${ENV_FILE}" up -d nextjs nginx
sleep 3

echo "[2/4] Requesting Let's Encrypt certificate via Certbot Webroot..."
certbot certonly \
  --webroot \
  --webroot-path "${WEBROOT}" \
  --email "${EMAIL}" \
  --agree-tos \
  --no-eff-email \
  --non-interactive \
  "${DOMAINS[@]}"

echo "[3/4] Restoring HTTPS Virtual Host and reloading Nginx..."
mv -f "${SSL_BACKUP_CONF}" "${ACTIVE_CONF}"
trap - EXIT

docker exec magnevents-nginx nginx -t
docker exec magnevents-nginx nginx -s reload

echo "[4/4] Verifying automated certificate renewal dry-run..."
certbot renew --dry-run

echo "SUCCESS: HTTPS enabled for magnevents.in & www.magnevents.in with auto-renewal verified."
