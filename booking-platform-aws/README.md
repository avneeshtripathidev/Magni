# Magnevents Booking Platform — AWS EC2 Production Architecture

Dedicated, self-contained AWS production deployment package for **Magnevents Booking Platform** (`https://aws.magnevents.in` staging/cutover -> `https://magnevents.in` / `https://www.magnevents.in`), isolated from `booking-platform/`, `artist-portal/`, and `admin-portal/`.

---

## 1. End-to-End AWS & Application Architecture

```
                               +---------------------------------------+
                               |      Internet Visitors & Bots         |
                               +-------------------+-------------------+
                                                   |
                                      DNS A Record: aws.magnevents.in
                                            -> Elastic IP: 54.66.238.47
                                                   |
                                                   v
+---------------------------------------------------------------------------------------------------+
|  AWS Cloud  (VPC: vpc-0b302d59c3c2f54be | Security Group: sg-02a96110ebf352a4a | Ports: 22/80/443) |
|                                                                                                   |
|  +---------------------------------------------------------------------------------------------+  |
|  | EC2 Instance: i-0e573b29f30f1f4ef  (t4g.micro ARM64 | 2 vCPU, 1 GiB RAM + 2 GB swap)       |  |
|  | OS: Ubuntu 24.04 LTS ARM64 | Storage: 30 GB EBS gp3 | UFW + Fail2ban + Logrotate + Cron     |  |
|  |                                                                                             |  |
|  |  +---------------------------------------------------------------------------------------+  |  |
|  |  | Docker Engine + Docker Compose v2 (Bridge Network: app_net)                           |  |  |
|  |  |                                                                                       |  |  |
|  |  |  +---------------------------------------------------------------------------------+  |  |  |
|  |  |  | Nginx Reverse Proxy (magnevents-nginx | nginx:1.27-alpine)                      |  |  |  |
|  |  |  |  - HTTP :80 -> /.well-known/acme-challenge/ (Certbot) & 301 Redirect -> HTTPS   |  |  |  |
|  |  |  |  - HTTPS :443 -> TLSv1.2/1.3 (Let's Encrypt Certbot auto-renew)                 |  |  |  |
|  |  |  |  - Preserves real client IP: Host, X-Real-IP, X-Forwarded-For, X-Forwarded-Proto|  |  |  |
|  |  |  |  - Bot Protection (nginx/conf.d/00-bot-protection.conf):                        |  |  |  |
|  |  |  |     * Verified Googlebot/Bingbot IP CIDR/rDNS   -> ALLOW (Unlimited)            |  |  |  |
|  |  |  |     * Protected User Routes (Auth/OTP/Bookings/                                 |  |  |  |
|  |  |  |       Contact/Artist & AI Search)              -> ALLOW (Zero rate limiting)    |  |  |  |
|  |  |  |     * Normal Human Visitors                    -> ALLOW (Unlimited)            |  |  |  |
|  |  |  |     * Unverified Bots & Scripts                -> 2r/s burst=10 -> HTTP 429     |  |  |  |
|  |  |  |     * Expiring Malicious Bot Blocklist         -> Temporary HTTP 403            |  |  |  |
|  |  |  +----------------------------------------+----------------------------------------+  |  |  |
|  |  |                                           |  proxy_pass http://nextjs:3000            |  |  |
|  |  |                                           v                                           |  |  |
|  |  |  +---------------------------------------------------------------------------------+  |  |  |
|  |  |  | Next.js 14.2.35 Standalone App (magnevents-nextjs | non-root nextjs:1001)       |  |  |  |
|  |  |  |  - App Router SSR / SSG Pages (/ , /weddings, /artists, /city/[city_slug], ...) |  |  |  |
|  |  |  |  - Integrated Backend API Routes (/api/contact, /api/ai-search, /api/ai-chat,   |  |  |  |
|  |  |  |    /api/campaigns/*, /api/hero-videos, /api/cron/*, /api/health)                |  |  |  |
|  |  |  |  - Multi-Signal Bot Classifier (lib/security/botDetector.js)                    |  |  |  |
|  |  |  +-------+------------------------+-----------------------+------------------------+  |  |  |
|  |  +----------|------------------------|-----------------------|---------------------------+  |  |
|  |             |                        |                       |                              |  |
|  |  Host Cron Jobs (/etc/cron.d/magnevents):                                                   |  |
|  |   - Every 5m: scripts/sync-verified-crawlers.mjs (Googlebot/Bingbot CIDR sync + bot audit)  |  |
|  |   - Every 5m: deploy/health-monitor.sh (RAM, disk, Docker health, SSL expiry, 403/429/5xx)  |  |
|  |   - Daily 09:00 IST: POST /api/cron/daily-report (Bearer CRON_SECRET)                       |  |
|  |   - Twice Daily: certbot renew --webroot (reloads Nginx automatically)                      |  |
|  +-------------|------------------------|-----------------------|------------------------------+  |
+----------------|------------------------|-----------------------|---------------------------------+
                 |                        |                       |
                 v                        v                       v
      +--------------------+   +--------------------+   +--------------------+
      | Existing Supabase  |   |   Cloudflare R2    |   | Groq AI & SMTP Host|
      | (PostgreSQL & Auth |   | (Media / Videos /  |   | (/api/ai-search,   |
      |  preserved intact) |   |  Posters via S3)   |   |  /api/ai-chat, Mail|
      +--------------------+   +--------------------+   +--------------------+
```

---

## 2. Architecture Flow Diagram (Mermaid)

```mermaid
flowchart LR
    Internet["Visitors & Crawlers"] --> DNS["DNS A: aws.magnevents.in -> 54.66.238.47"]
    DNS --> SG["AWS Security Group (22, 80, 443)"]
    SG --> Nginx["Nginx 1.27 Container (:80 / :443 SSL)"]

    Nginx -->|Verified Googlebot/Bingbot| App["Next.js 14 Standalone Container (:3000)"]
    Nginx -->|Protected Auth/OTP/Bookings/AI Search| App
    Nginx -->|Normal Humans| App
    Nginx -->|Suspicious Unverified Bots| Throttle["Bot-Only Rate Limit (HTTP 429 + Retry-After)"]
    Nginx -->|Confirmed Multi-Signal Malicious Bots| Block["Expiring Temp Block (HTTP 403)"]

    App --> Supabase["Existing Supabase PostgreSQL"]
    App --> R2["Existing Cloudflare R2 Storage"]
    App --> Groq["Groq AI & SMTP Mail"]

    Cron["Host Cron (Every 5m)"] -->|Sync Google/Bing CIDRs + Audit Logs| Nginx
    GHA["GitHub Actions (ubuntu-latest ARM64 Build)"] -->|SCP + SSH deploy.sh (Auto-Rollback)| Nginx
```

---

## 3. Repository & Directory Structure (`booking-platform-aws/`)

| Path | Purpose |
|---|---|
| [Dockerfile](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/Dockerfile) | 3-stage ARM64/AMD64 multi-stage build (`node:20-bookworm-slim`), standalone bundle, non-root `nextjs:nodejs` (`uid 1001`), healthcheck & `STOPSIGNAL SIGTERM`. Secrets excluded. |
| [docker-compose.yml](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/docker-compose.yml) | Orchestrates `magnevents-nextjs` (`700m` RAM limit + `1700m` swap cap) and `magnevents-nginx` with log rotation & health dependencies. |
| [nginx/nginx.conf](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/nginx/nginx.conf) | Main Nginx config (`gzip`, JSON `bot_audit` logging, `public_ssr_cache` proxy cache zone). |
| [nginx/conf.d/00-bot-protection.conf](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/nginx/conf.d/00-bot-protection.conf) | Bot-only `limit_req_zone` (`2r/s`) that keeps `$bot_only_limit_key` empty (`""` = unlimited) for humans, verified Googlebot/Bingbot, and protected user routes. |
| [nginx/conf.d/default.conf](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/nginx/conf.d/default.conf) | HTTPS virtual host (`aws.magnevents.in`, Let's Encrypt TLS, streaming `/api/ai-chat`, 1-year `/_next/static/` cache, security headers). |
| [nginx/conf.d/default.ssl.conf.template](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/nginx/conf.d/default.ssl.conf.template) | Canonical HTTPS template restored automatically by `init-ssl.sh`. |
| [nginx/conf.d/default.bootstrap.conf.template](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/nginx/conf.d/default.bootstrap.conf.template) | HTTP-only port `80` virtual host used before DNS cutover & Certbot issuance. |
| [lib/security/botDetector.mjs](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/lib/security/botDetector.mjs) | 5-tier classifier (`normal_human`, `verified_search_crawler`, `unknown_crawler`, `suspicious_bot`, `malicious_bot`), IPv4/IPv6 CIDR matching, rDNS+fDNS check, expiring JSON block store. |
| [scripts/sync-verified-crawlers.mjs](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/scripts/sync-verified-crawlers.mjs) | Fetches official Googlebot/Bingbot IP ranges and analyzes `bot_audit.log` to generate expiring Nginx `geo` allow/block maps. |
| [app/api/health/route.js](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/app/api/health/route.js) | Liveness health endpoint (`GET /api/health`) returning uptime & RSS telemetry (`Cache-Control: no-store`). |
| [deploy/ec2-setup.sh](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/deploy/ec2-setup.sh) | Fresh Ubuntu bootstrap: Docker, 2 GB swap, UFW firewall, Fail2ban, key-only SSH hardening, logrotate, and 4 cron jobs. |
| [deploy/init-ssl.sh](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/deploy/init-ssl.sh) | Verifies DNS alignment -> issues Let's Encrypt cert -> enables HTTPS `default.conf` -> tests `certbot renew --dry-run`. |
| [deploy/deploy.sh](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/deploy/deploy.sh) | Zero-surprise deployment with `:rollback` image tagging, 40s `/api/health` verification, and automatic rollback on failure. |
| [deploy/rollback.sh](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/deploy/rollback.sh) | Restores `magnevents-booking:rollback` cleanly and verifies `/api/health`. |
| [deploy/health-monitor.sh](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/deploy/health-monitor.sh) | Appends structured JSON health metrics (RAM%, disk%, container health, SSL days left, recent 429/403/5xx) every 5 minutes. |
| [.github/workflows/deploy-booking-aws.yml](file:///c:/Users/avani/Desktop/magnivercel/.github/workflows/deploy-booking-aws.yml) | Runs tests (`npm test`), builds `linux/arm64` Docker image outside EC2 via QEMU/Buildx, transfers tarball, and runs `deploy.sh`. |
| [AWS_DEPLOYMENT_GUIDE.md](file:///c:/Users/avani/Desktop/magnivercel/booking-platform-aws/AWS_DEPLOYMENT_GUIDE.md) | Cost breakdown, EC2/DNS provisioning guide, GitHub Actions secret checklist, backup & maintenance handbook. |

---

## 4. Infrastructure & Cost Overview

- **Active AWS Account Region:** `ap-southeast-2` (Sydney) — enforced by AWS Organizations SCP `p-nrrh45j9` on account `898123863632`.
- **EC2 Compute:** `t4g.micro` (2 vCPU Graviton2 ARM64, 1 GiB RAM + 2 GB `/swapfile`) — **\$0.0106/hr (~\$7.74/mo)**.
- **EBS Root Volume:** `30 GB gp3` — **\$0.096/GB-mo (\$2.88/mo)**.
- **Elastic Public IPv4:** `54.66.238.47` (`eipalloc-06cb7d6ed7c658df7`) — **\$0.005/hr (\$3.65/mo)**.
- **6-Month Estimated Total (`ap-southeast-2`):** **\$14.27/mo (\$85.62 / 6 months On-Demand)** before any AWS Free Plan credits — comfortably within the **\$20/mo (\$120 / 6 months)** budget.
- **Database & Media:** Uses existing Supabase + Cloudflare R2 (zero RDS/S3 migration overhead).
- **CloudFront:** Disabled at launch; Nginx handles compression and immutable static asset caching without extra cost or cookie-forwarding risk.

---

## 5. Quick Operations Reference

```bash
# View container state & health
docker ps && curl -fsS http://127.0.0.1:3000/api/health

# Enable HTTPS after pointing aws.magnevents.in A record -> 54.66.238.47
sudo /opt/magnevents/booking-platform-aws/deploy/init-ssl.sh founder@magnevents.in aws.magnevents.in

# Inspect bot activity & health logs
tail -n 30 /var/log/magnevents-nginx/bot_audit.log
tail -n 30 /var/log/magnevents-health.log

# Trigger manual rollback to previous image tag
/opt/magnevents/booking-platform-aws/deploy/rollback.sh
```
