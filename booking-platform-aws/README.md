# Magnevents Booking Platform — AWS Structure, Services & Request Calling Flow

Dedicated, isolated AWS production hosting package for **Magnevents Booking Platform** (`https://aws.magnevents.in` -> future cutover to `https://magnevents.in` / `https://www.magnevents.in`), keeping `booking-platform/`, `artist-portal/`, `admin-portal/`, and existing Supabase/R2 backends untouched.

---

## 1. AWS Infrastructure Structure (High-Level Diagram)

```
                               +---------------------------------------+
                               |    Human Browsers, Bots & Crawlers    |
                               +-------------------+-------------------+
                                                   |
                                   DNS A Record: aws.magnevents.in
                                  (Cloudflare DNS-only -> 54.66.238.47)
                                                   |
                                                   v
+---------------------------------------------------------------------------------------------------+
|  AWS Account: 898123863632  |  Region: ap-southeast-2 (Sydney, allowed by SCP p-nrrh45j9)         |
|  VPC: vpc-0b302d59c3c2f54be |  Subnet: subnet-006a66d0aae6814ed |  SG: sg-02a96110ebf352a4a       |
|  Inbound Allowed: 22/tcp (SSH), 80/tcp (HTTP + ACME), 443/tcp (HTTPS)                             |
|                                                                                                   |
|  +---------------------------------------------------------------------------------------------+  |
|  | EC2 Instance: i-0e573b29f30f1f4ef  (t4g.micro Graviton2 ARM64 | 2 vCPU, 1 GiB RAM + 2 GiB swap) |
|  | OS: Ubuntu 24.04 LTS ARM64 | Storage: 30 GB EBS gp3 | UFW + Fail2ban + Logrotate + Cron     |  |
|  | Elastic IP Attached: 54.66.238.47 (eipalloc-06cb7d6ed7c658df7)                               |  |
|  |                                                                                             |  |
|  |  +---------------------------------------------------------------------------------------+  |  |
|  |  | Docker Engine + Docker Compose v2 (Internal Bridge Network: app_net)                  |  |  |
|  |  |                                                                                       |  |  |
|  |  |  +---------------------------------------------------------------------------------+  |  |  |
|  |  |  | Container 1: magnevents-nginx  (nginx:1.27-alpine | Ports 80 & 443)             |  |  |  |
|  |  |  |  1. Port 80 -> /.well-known/acme-challenge/ (Certbot) & 301 -> https://aws...   |  |  |  |
|  |  |  |  2. Port 443 -> TLSv1.2/1.3 Termination (Let's Encrypt YE1, auto-renewed)       |  |  |  |
|  |  |  |  3. Injects Host, X-Real-IP, X-Forwarded-For, X-Forwarded-Proto headers         |  |  |  |
|  |  |  |  4. Evaluates Bot Protection (nginx/conf.d/00-bot-protection.conf):             |  |  |  |
|  |  |  |     - Verified Googlebot/Bingbot CIDRs          -> ALLOW (Unlimited)            |  |  |  |
|  |  |  |     - Auth/OTP/Bookings/Contact/Artist/AI Search -> ALLOW (Unlimited)           |  |  |  |
|  |  |  |     - Normal Human Browsers                     -> ALLOW (Unlimited)            |  |  |  |
|  |  |  |     - Unverified Bots / Scripts                 -> 2r/s burst=10 -> HTTP 429    |  |  |  |
|  |  |  |     - Expiring Malicious Bot Blocklist          -> Temporary HTTP 403           |  |  |  |
|  |  |  +----------------------------------------+----------------------------------------+  |  |  |
|  |  |                                           |  http://nextjs:3000 (Docker DNS)          |  |  |
|  |  |                                           v                                           |  |  |
|  |  |  +---------------------------------------------------------------------------------+  |  |  |
|  |  |  | Container 2: magnevents-nextjs (Next.js 14.2.35 Standalone | non-root uid 1001) |  |  |  |
|  |  |  |  1. middleware.js: Exploit probe 404 drop + SEO canonical/trailing-slash rules  |  |  |  |
|  |  |  |  2. App Router Pages: /, /artists, /weddings, /pricing, /ai-search, /city/*     |  |  |  |
|  |  |  |  3. Backend API Routes: /api/contact, /api/ai-search, /api/ai-chat,             |  |  |  |
|  |  |  |     /api/campaigns/*, /api/hero-videos, /api/cron/*, /api/health                |  |  |  |
|  |  |  |  4. Bot Analyzer Engine: lib/security/botDetector.mjs                           |  |  |  |
|  |  |  +-------+------------------------+-----------------------+------------------------+  |  |  |
|  |  +----------|------------------------|-----------------------|---------------------------+  |  |
|  |             |                        |                       |                              |  |
|  |  Host Cron Jobs (/etc/cron.d/magnevents):                                                   |  |
|  |   - Every 5m: sync-verified-crawlers.mjs (Googlebot/Bingbot CIDRs + expiring block sync)   |  |
|  |   - Every 5m: deploy/health-monitor.sh (RAM%, disk%, container health, SSL days, 429/403/5xx)| |
|  |   - Daily 09:00 IST (03:30 UTC): POST /api/cron/daily-report (Bearer CRON_SECRET)           |  |
|  |   - Twice Daily: certbot renew --webroot -> reloads Nginx seamlessly                        |  |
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

## 2. AWS Services Used & Why Other Services Were Omitted

| Service / Resource | Exact Identifier / Spec | Role in Architecture | Monthly Cost (`ap-southeast-2`) |
|---|---|---|---|
| **Amazon EC2** | `i-0e573b29f30f1f4ef` (`t4g.micro` ARM64, Ubuntu 24.04) | Runs Docker Engine, Nginx Reverse Proxy, and Next.js 14 standalone server (app + APIs together) | **\$7.74/mo** (`\$0.0106/hr`) |
| **Amazon EBS (`gp3`)** | 30 GB single-AZ root volume | Stores OS, Docker images, logs, Let's Encrypt certs, and 500 MB Nginx cache | **\$2.88/mo** (`\$0.096/GB-mo`) |
| **Elastic IPv4** | `54.66.238.47` (`eipalloc-06cb7d6ed7c658df7`) | Static public IP so DNS `aws.magnevents.in` never breaks across reboots | **\$3.65/mo** (`\$0.005/hr`) |
| **Amazon VPC & Subnet** | `vpc-0b302d59c3c2f54be` / `subnet-006a66d0aae6814ed` | Default VPC networking with public IP routing | \$0.00 |
| **EC2 Security Group** | `sg-02a96110ebf352a4a` | Stateful cloud firewall opening only TCP `22` (SSH), `80` (HTTP), `443` (HTTPS) | \$0.00 |
| **EC2 Key Pair & Instance Connect** | `magnevents-aws-booking-key` + `ed25519` deploy key | Key-only SSH login for server administration and CI/CD deployment | \$0.00 |
| **AWS Systems Manager (SSM)** | Public Ubuntu AMI parameter lookup | Resolves verified official Ubuntu 24.04 LTS ARM64 AMI ID at launch | \$0.00 |
| **Data Transfer Out** | ≤100 GB/mo AWS Free Tier | Outbound traffic (text/HTML/API JSON; heavy video streams offloaded to Cloudflare R2) | **\$0.00/mo** |
| **Total On-Demand** | — | — | **\$14.27/mo (`\$85.62` / 6 mos)** |

### Services Intentionally NOT Used (Keeping Complexity & Cost Low)
- **AWS Lambda / API Gateway:** Booking Platform is a unified Next.js App Router app (`app/` + `app/api/**`) — keeping everything in one EC2 container avoids cold starts and timeouts.
- **Amazon RDS / Aurora / S3 / ElastiCache:** You already run managed **Supabase** (PostgreSQL + Auth) and **Cloudflare R2** (`@aws-sdk/client-s3`), so migrating them would double cost for zero benefit.
- **AWS WAF / Redis / CloudFront / Route 53:** Multi-signal bot detection runs locally in Nginx + Node (`lib/security/botDetector.mjs`) using flat auto-expiring map files instead of paid WAF/Redis; Cloudflare remains your DNS provider (`DNS only`).

---

## 3. Complete Step-by-Step Request & Calling Flow

### A. Live User, Crawler, or Bot Request Flow

```mermaid
sequenceDiagram
    autonumber
    participant Client as Browser / Googlebot / Script
    participant DNS as Cloudflare DNS (DNS Only)
    participant FW as AWS Security Group + UFW
    participant Nginx as magnevents-nginx (:80 / :443)
    participant Next as magnevents-nextjs (:3000)
    participant Ext as Supabase / Cloudflare R2 / Groq / SMTP

    Client->>DNS: Resolve aws.magnevents.in
    DNS-->>Client: 54.66.238.47

    Client->>FW: TCP :80 or :443
    FW->>Nginx: Forward allowed traffic (22/80/443 only)

    alt Port 80 HTTP request
        Nginx-->>Client: 200 (if /.well-known/acme-challenge/) OR 301 -> https://aws.magnevents.in
    end

    Note over Client,Nginx: Port 443 TLSv1.2/1.3 Handshake (Let's Encrypt Cert)
    Nginx->>Nginx: Evaluate $verified_search_bot, $is_protected_user_route, $enforce_bot_block, $bot_only_limit_key

    alt Confirmed Malicious Bot (in blocked_bots.conf & non-protected route)
        Nginx-->>Client: HTTP 403 Forbidden (temporary expiring block)
    else Unverified Bot / Script Burst (>10 burst @ 2r/s on public route)
        Nginx-->>Client: HTTP 429 Too Many Requests + Retry-After: 30
    else Verified Googlebot / Bingbot, Protected User Route, or Normal Human
        alt /_next/static/* or /posters|assets|images/*
            Nginx->>Next: Fetch once on miss
            Nginx-->>Client: Cached static asset (1y immutable / 30d)
        else /api/ai-chat (Streaming)
            Nginx->>Next: Proxy w/ proxy_buffering off & WebSocket headers
            Next->>Ext: Groq AI streaming API
            Ext-->>Next: Token stream
            Next-->>Client: Stream response (never cached)
        else /api/contact, /api/ai-search, /api/hero-videos, Auth/OTP APIs
            Nginx->>Next: Proxy w/ X-Real-IP, X-Forwarded-For, cache off
            Next->>Ext: Query Supabase PostgreSQL / R2 S3 / Groq / SMTP
            Ext-->>Next: DB/Storage/Email result
            Next-->>Client: JSON response (Cache-Control: no-store)
        else Public SSR/SEO Pages (/, /artists, /weddings, /city/*)
            Nginx->>Next: Check middleware.js (404 probes, canonical rules) + Render React/SSR
            Next->>Ext: Supabase public catalog query (no-store)
            Ext-->>Next: Artist/city rows
            Next-->>Nginx: Rendered HTML + Cache-Control
            Nginx-->>Client: HTML response + X-Cache-Status + Security Headers
        end
    end
```

### Trace of What Happens on Every Incoming Call
1. **DNS Lookup:** Client queries `aws.magnevents.in`, receives `54.66.238.47` directly (Cloudflare **DNS only** keeps real client IP intact).
2. **Firewall Layers:** AWS Security Group (`sg-02a96110ebf352a4a`) + Ubuntu `UFW` permit only ports `22`, `80`, and `443`. Fail2ban protects SSH (`22`).
3. **HTTP (`:80`) Normalization:**
   - Certbot ACME requests (`/.well-known/acme-challenge/`) serve directly from `/var/www/certbot`.
   - Internal container health probe (`http://127.0.0.1/nginx-health`) returns `200 ok`.
   - Any bare-IP visit (`http://54.66.238.47/...`) or HTTP hostname request returns **`301 -> https://aws.magnevents.in$request_uri`**.
4. **HTTPS (`:443`) Security & Bot Classification (`nginx/conf.d/00-bot-protection.conf`):**
   - **Verified Search Crawlers (`$verified_search_bot = 1`):** Official Googlebot & Bingbot CIDRs get `$bot_only_limit_key = ""` (never rate-limited, never blocked).
   - **Protected User Routes (`$is_protected_user_route = 1`):** `/api/contact`, `/api/bookings*`, `/api/ai-*`, `/api/health`, `/artists/*`, `/ai-search`, `/book`, and `/login|/otp|/auth|/verify` routes ALWAYS get `$bot_only_limit_key = ""` (zero throttling for bookings, forms, OTP, or search).
   - **Normal Human Visitors:** Standard browsers with non-bot UAs get `$bot_only_limit_key = ""` (zero throttling).
   - **Suspicious Unverified Scripts/Bots:** Throttled progressively (`2r/s`, `burst=10`, returning HTTP `429` JSON + `Retry-After: 30`).
   - **Confirmed Malicious Scanners:** IP ranges flagged in `blocked_bots.conf` get temporary HTTP `403` (auto-expiring after 15–60 min).
   - All proxy calls preserve **`Host`**, **`X-Real-IP`**, **`X-Forwarded-For`**, and **`X-Forwarded-Proto`**.
5. **Next.js Container (`magnevents-nextjs`, internal `127.0.0.1:3000` inside `app_net`):**
   - `middleware.js` drops common CMS/PHP exploit scans (`.php`, `.env`, `/wp-login`, etc.) with `404` and normalizes SEO trailing slashes & paid search parameters.
   - App Router renders SSR/SSG pages (`/` , `/artists`, `/weddings`, `/city/[city_slug]`, etc.) and handles API calls (`/api/contact`, `/api/hero-videos`, `/api/ai-search`, `/api/ai-chat`, `/api/health`, `/api/cron/daily-report`).
6. **External Services:** Next.js communicates outbound over HTTPS/TLS directly to existing **Supabase**, **Cloudflare R2**, **Groq API**, and **SMTP**.

---

## 4. Background Automation & CI/CD Calling Flows

| Schedule / Trigger | Script / Endpoint | What It Calls & Updates |
|---|---|---|
| **Every 5 minutes (Host Cron)** | `scripts/sync-verified-crawlers.mjs` | Downloads official Googlebot/Bingbot IP JSON feeds (`googlebot.json`, `special-crawlers.json`, `bingbot.json`), verifies rDNS/fDNS + scores recent trailing-60s patterns from `/var/log/magnevents-nginx/bot_audit.log` using `lib/security/botDetector.mjs`, writes expiring `/tmp/magnevents-bot-blocks.json` + `nginx/generated/*.conf`, and reloads Nginx safely (`nginx -t && nginx -s reload`). |
| **Every 5 minutes (Host Cron)** | `deploy/health-monitor.sh` | Records CPU/RAM usage, root disk %, Docker health checks, SSL cert days left, and `429/403/5xx` counts to `/var/log/magnevents-health.log` (rotated 14 days by `logrotate`). |
| **Daily `09:00 IST` (`03:30 UTC`)** | Host Cron `curl` -> `POST http://127.0.0.1:3000/api/cron/daily-report` | Sends daily booking inquiry email digest using `Authorization: Bearer $CRON_SECRET` from `.env.production`. |
| **Twice Daily (`02:17` & `14:17 UTC`)** | `certbot renew --webroot` | Renews Let's Encrypt certificate via `/var/www/certbot` and runs `docker exec magnevents-nginx nginx -s reload`. |
| **Git Push to `main` (`booking-platform-aws/**`)** | `.github/workflows/deploy-booking-aws.yml` | Runs `npm test`, builds `linux/arm64` Docker image outside EC2 via QEMU/Buildx, and (once EC2 SSH secrets are set) uploads image tarball to EC2 & runs `deploy/deploy.sh` with automatic `:rollback` on health failure. |

---

## 5. Folder Structure Reference (`booking-platform-aws/`)

| Path | Responsibility |
|---|---|
| [`Dockerfile`](./Dockerfile) | 3-stage ARM64/AMD64 multi-stage build (`node:20-bookworm-slim`), standalone bundle, non-root `nextjs` user (`uid 1001`), healthcheck & `STOPSIGNAL SIGTERM` |
| [`docker-compose.yml`](./docker-compose.yml) | Runs `magnevents-nextjs` (`700m` RAM / `1700m` swap cap) + `magnevents-nginx` with log rotation & health checks |
| [`nginx/nginx.conf`](./nginx/nginx.conf) | Global Nginx settings (`gzip`, `bot_audit` + `main` log formats, `public_ssr_cache`) |
| [`nginx/conf.d/00-bot-protection.conf`](./nginx/conf.d/00-bot-protection.conf) | Bot-only rate limit zones, route exemptions, and `$enforce_bot_block` safety map |
| [`nginx/conf.d/default.conf`](./nginx/conf.d/default.conf) | Live HTTPS virtual host (`aws.magnevents.in`), bare-IP -> HTTPS domain redirect, TLS config, API/streaming/static routing |
| [`nginx/conf.d/default.ssl.conf.template`](./nginx/conf.d/default.ssl.conf.template) | Canonical HTTPS template restored by `init-ssl.sh` |
| [`nginx/conf.d/default.bootstrap.conf.template`](./nginx/conf.d/default.bootstrap.conf.template) | HTTP-only bootstrap config used before initial Certbot cert issuance |
| [`lib/security/botDetector.mjs`](./lib/security/botDetector.mjs) | 5-tier multi-signal bot classifier, IPv4/IPv6 CIDR matching, rDNS+fDNS verifier, and `ExpiringBotBlockStore` |
| [`scripts/sync-verified-crawlers.mjs`](./scripts/sync-verified-crawlers.mjs) | Google/Bing IP feed fetcher & pipe-delimited log analyzer updating Nginx geo files |
| [`app/api/health/route.js`](./app/api/health/route.js) | `GET /api/health` container/load health endpoint (`Cache-Control: no-store`) |
| [`deploy/ec2-setup.sh`](./deploy/ec2-setup.sh) | Fresh Ubuntu 24.04 hardening: Docker, 2 GB swapfile, UFW, Fail2ban, key-only SSH, logrotate, cron |
| [`deploy/init-ssl.sh`](./deploy/init-ssl.sh) | DNS pre-check + Let's Encrypt Certbot issuance + HTTPS config activation + renewal dry-run |
| [`deploy/deploy.sh`](./deploy/deploy.sh) / [`deploy/rollback.sh`](./deploy/rollback.sh) | Tags `:rollback`, deploys image, polls `/api/health`, auto-rolls back if unhealthy |
| [`deploy/health-monitor.sh`](./deploy/health-monitor.sh) | Emits single-line JSON metrics for RAM, disk, containers, SSL expiry, and HTTP `429`/`403`/`5xx` counts |
| [`AWS_DEPLOYMENT_GUIDE.md`](./AWS_DEPLOYMENT_GUIDE.md) | 6-month cost tables (`ap-southeast-2` & `ap-south-1`), DNS/GitHub secret setup, backup & cutover runbook |
| [`../.github/workflows/deploy-booking-aws.yml`](../.github/workflows/deploy-booking-aws.yml) | Automated test, ARM64 Docker build, and SSH deploy/rollback workflow |
