#!/usr/bin/env bash
# ==============================================================================
# Magnevents AWS EC2 Ubuntu LTS Initial Server Hardening & Setup Script
# Target: AWS EC2 t4g.small (Ubuntu 24.04 LTS ARM64, ap-south-1 Mumbai)
# Run once as root / sudo on a fresh EC2 instance.
# ==============================================================================
set -euo pipefail

APP_ROOT="${APP_ROOT:-/opt/magnevents}"
DEPLOY_DIR="${APP_ROOT}/booking-platform-aws"
CERTBOT_WEBROOT="/var/www/certbot"
NGINX_LOG_DIR="/var/log/magnevents-nginx"

echo "[1/7] Installing OS packages (Docker, Compose v2, UFW, Fail2ban, Certbot, Node.js, jq)..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y --no-install-recommends \
  ca-certificates \
  curl \
  git \
  jq \
  ufw \
  fail2ban \
  certbot \
  logrotate \
  unattended-upgrades \
  nodejs \
  docker.io \
  docker-compose-v2

systemctl enable docker
systemctl start docker

if id -u ubuntu >/dev/null 2>&1; then
  usermod -aG docker ubuntu || true
fi

echo "[2/7] Configuring 2 GB swapfile for memory burst safety (t4g.small)..."
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  sysctl -w vm.swappiness=10
  echo 'vm.swappiness=10' > /etc/sysctl.d/99-magnevents-swap.conf
fi

echo "[3/7] Configuring UFW firewall (SSH 22, HTTP 80, HTTPS 443 only)..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP / ACME'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable

echo "[4/7] Enabling Fail2ban SSH protection & key-only SSH hardening..."
systemctl enable fail2ban
systemctl restart fail2ban

if [ -s /home/ubuntu/.ssh/authorized_keys ] || [ -s /root/.ssh/authorized_keys ]; then
  cat >/etc/ssh/sshd_config.d/99-magnevents-hardening.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
PubkeyAuthentication yes
MaxAuthTries 4
EOF
  systemctl reload ssh || systemctl reload sshd || true
fi

echo "[5/7] Creating application, Certbot & bounded log directories..."
mkdir -p "${APP_ROOT}" "${CERTBOT_WEBROOT}" "${NGINX_LOG_DIR}"
touch /var/log/magnevents-health.log /var/log/magnevents-bot-sync.log /var/log/magnevents-cron.log /var/log/magnevents-5h-report.log

echo "[6/7] Configuring logrotate for Nginx, bot audit, and health logs..."
cat >/etc/logrotate.d/magnevents <<EOF
${NGINX_LOG_DIR}/*.log /var/log/magnevents-health.log /var/log/magnevents-bot-sync.log /var/log/magnevents-cron.log /var/log/magnevents-5h-report.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    copytruncate
}
EOF

echo "[7/7] Installing cron jobs (5h crawler & audit, 5h EC2 report, health monitor, SSL renewal, daily report)..."
cat >/etc/cron.d/magnevents <<EOF
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

# Run 5-hour verified crawler IP sync + SEO sitemap/audit refresh every 5 hours (00:00, 05:00, 10:00, 15:00, 20:00 UTC)
0 */5 * * * root if [ -x ${DEPLOY_DIR}/deploy/run-5h-crawler.sh ]; then ${DEPLOY_DIR}/deploy/run-5h-crawler.sh >> /var/log/magnevents-bot-sync.log 2>&1; fi

# Send 5-hour EC2 health, load & live log email report (5 min after crawler run)
5 */5 * * * root if [ -x ${DEPLOY_DIR}/deploy/send-5h-ec2-report.sh ]; then ${DEPLOY_DIR}/deploy/send-5h-ec2-report.sh >> /var/log/magnevents-5h-report.log 2>&1; fi

# Lightweight health & resource monitor every 5 minutes
*/5 * * * * root if [ -x ${DEPLOY_DIR}/deploy/health-monitor.sh ]; then ${DEPLOY_DIR}/deploy/health-monitor.sh >> /var/log/magnevents-health.log 2>&1; fi

# Automated Let's Encrypt renewal check twice daily
17 2,14 * * * root certbot renew --webroot -w ${CERTBOT_WEBROOT} --quiet --deploy-hook "docker exec magnevents-nginx nginx -s reload" >> /var/log/magnevents-health.log 2>&1

# Daily booking platform summary email report (09:00 IST / 03:30 UTC)
30 3 * * * root if [ -f ${DEPLOY_DIR}/.env.production ]; then set -a && . ${DEPLOY_DIR}/.env.production && set +a && curl -fsS -m 30 -X POST -H "Authorization: Bearer \${CRON_SECRET}" http://127.0.0.1:3000/api/cron/daily-report >> /var/log/magnevents-cron.log 2>&1 || true; fi
EOF
chmod 644 /etc/cron.d/magnevents

echo "====================================================================="
echo "EC2 setup complete."
echo "Next manual steps:"
echo "  1. Clone/sync repository into ${APP_ROOT}"
echo "  2. Copy ${DEPLOY_DIR}/.env.example -> ${DEPLOY_DIR}/.env.production and fill secrets"
echo "  3. Point DNS records for magnevents.in & www.magnevents.in to this EC2 Elastic IP"
echo "  4. Run: sudo ${DEPLOY_DIR}/deploy/init-ssl.sh founder@magnevents.in magnevents.in,www.magnevents.in --force"
echo "====================================================================="
