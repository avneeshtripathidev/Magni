# Magnevents Booking Platform – AWS EC2 Production Deployment Guide

> **Scope Isolation:** `booking-platform-aws/` is the dedicated AWS hosting package exclusively for the **Magnevents Booking Platform** (`https://magnevents.in`). Existing `booking-platform/`, `artist-portal/`, `admin-portal/`, and Supabase schemas remain untouched.

---

## 1. Architecture Summary

The codebase audit confirmed that the Magnevents Booking Platform is a **unified Next.js 14.2.0 (`app/` router + `app/api/**` backend routes)** application connected to:
- **Supabase** (`@supabase/supabase-js`) for PostgreSQL & media metadata
- **Cloudflare R2** (`@aws-sdk/client-s3`) for hero videos/media objects
- **SMTP (Nodemailer)** for booking & daily-report emails
- **Groq API** for `/api/ai-search` and `/api/ai-chat`

```
Internet (HTTPS :443 / HTTP :80 -> 301 HTTPS)
   │
   ▼
Nginx 1.27 Reverse Proxy (Container: magnevents-nginx)
   ├─ Verified Googlebot & Bingbot IP/rDNS Allowlist (No throttling)
   ├─ Protected Route Exemption (Auth/OTP/Bookings/Contact/AI Search = Unlimited)
   ├─ Progressive Bot-Only Rate Limiting (Unverified scripts/bots = 2r/s -> 429)
   ├─ Temp Expiring Malicious Bot Blocklist (403 auto-expiring 15–60 min)
   ├─ Let's Encrypt Certbot SSL + Auto-Renewal
   └─ Static Asset Caching (/_next/static/, /posters/, /assets/)
   │
   ▼
Next.js 14 Standalone App (Container: magnevents-nextjs, ARM64 non-root user)
   ├─ SSR / SSG / SEO Pages + Sitemaps + Robots
   ├─ Backend API Routes (/api/contact, /api/ai-search, /api/ai-chat, /api/health, ...)
   └─ Outbound to Existing Supabase, Cloudflare R2, Groq, and SMTP
```

---

## 2. EC2 Instance Selection & 6-Month Budget Verification

> **Active Account Region Finding:** Your AWS New Experience account (`898123863632`, profile `magnevents`) enforces an AWS Organizations SCP (`p-nrrh45j9`) restricting EC2 operations to **Sydney (`ap-southeast-2`)**, while `ap-south-1` (Mumbai) is explicitly denied until account region restrictions are lifted. All Sydney prices below were fetched live via AWS Pricing API (`2026-12-01`).

Target Budget: **\$20/month | \$120 for 6 months**.

### Active Region: `ap-southeast-2` (Sydney — Enabled Now)

| Tier / Scenario | EC2 Instance | Storage (EBS `gp3` @ \$0.096/GB-mo) | Public IPv4 | Data Transfer Out (AWS Free Tier: 100 GB/mo free) | Monthly Total (USD) | 6-Month Total (USD) | Approx 6-Mo INR (~₹85.5/USD + 18% GST) |
|---|---|---|---|---|---|---|---|
| **Recommended Within Budget** | **`t4g.micro`** (2 vCPU, 1 GiB RAM + 2 GB swap, ARM64) | 30 GB `gp3` (\$2.88) | \$3.65 | \$0.00 (≤100 GB) | **\$14.27/mo** | **\$85.62** | **~₹8,638** |
| *Higher RAM Alt.* | *`t4g.small` (2 vCPU, 2 GiB RAM, ARM64)* | *30 GB `gp3` (\$2.88)* | *\$3.65* | *\$0.00* | *\$22.01/mo* | *\$132.06 (Over \$120 On-Demand)* | *—* |

### Target Migration Region: `ap-south-1` (Mumbai — Lowest Latency for India Once Unrestricted)

| Tier / Scenario | EC2 Instance | Storage (EBS `gp3`) | Public IPv4 | Data Transfer Out (≤100 GB/mo free) | Monthly Total (USD) | 6-Month Total (USD) | Approx 6-Mo INR (~₹85.5/USD + 18% GST) |
|---|---|---|---|---|---|---|---|
| **Minimum (1 GB RAM)** | `t4g.micro` (2 vCPU, 1 GB RAM) | 20 GB `gp3` (\$1.82) | \$3.65 | \$0.00 | **\$9.56/mo** | **\$57.36** | ~₹5,786 |
| **Recommended (2 GB RAM)** | **`t4g.small`** (2 vCPU, 2 GB RAM, ARM64) | 30 GB `gp3` (\$2.74) | \$3.65 | \$0.00 | **\$14.57/mo** | **\$87.42** | **~₹8,820** |
| **Higher Traffic (250 GB egress)** | `t4g.small` (2 vCPU, 2 GB RAM) | 30 GB `gp3` (\$2.74) | \$3.65 | ~\$16.39 (~150 GB billable @ \$0.1093/GB) | **\$30.96/mo** | **\$185.76** | ~₹18,742 |
| *Rejected x86 Alt.* | *`t3.small` (2 vCPU, 2 GB x86)* | *30 GB `gp3` (\$2.74)* | *\$3.65* | *\$0.00* | *\$22.74/mo* | *\$136.44 (Over \$120!)* | *—* |

- **Why `t4g.micro` (in Sydney) / `t4g.small` (in Mumbai):** Keeps 6-month On-Demand cost strictly inside **\$120 (\$85.62 / 6 months in Sydney)**. Standalone Next.js RSS at boot measures **~72 MB**, so with a **2 GB swapfile** and GitHub Actions off-box builds, `t4g.micro` runs cleanly. If AWS Free Plan / New Experience credits apply to your account, credits offset these charges first.
- **Note on Elastic IP:** Attaching 1 Elastic IP to a running EC2 instance uses the same **\$0.005/hr (~\$3.65/mo)** public IPv4 charge (do not leave unattached EIPs idle).
- **CloudFront Evaluation (Optional — Disabled by Default):** Nginx already serves gzip + immutable browser caching on `/_next/static/*` (1 year) and media assets are served cleanly via R2 CDN/public paths. CloudFront free tier covers 1 TB egress/month, but misconfigured cookies/cache rules risk breaking dynamic Next.js/API behavior without meaningful benefit at launch. Re-evaluate only if egress exceeds 100 GB/mo.

---

## 3. Initial EC2 Setup (Run Once After Instance Launch)

1. **Launch Ubuntu 24.04 LTS (ARM64)** `t4g.micro` in `ap-southeast-2` (or `t4g.small` once `ap-south-1` is enabled) with:
   - **30 GB `gp3`** root EBS volume
   - Security Group inbound rules: `22/tcp` (ideally restricted to your IP + GitHub Runner), `80/tcp` (`0.0.0.0/0`), `443/tcp` (`0.0.0.0/0`)
   - Attach **1 Elastic IP**
2. **SSH into EC2 and run bootstrap hardening:**
   ```bash
   sudo mkdir -p /opt/magnevents && sudo chown ubuntu:ubuntu /opt/magnevents
   git clone <YOUR_GITHUB_REPO_URL> /opt/magnevents/repo
   # Or rsync/copy booking-platform-aws into /opt/magnevents/booking-platform-aws
   ln -sfn /opt/magnevents/repo/booking-platform-aws /opt/magnevents/booking-platform-aws
   chmod +x /opt/magnevents/booking-platform-aws/deploy/*.sh
   sudo /opt/magnevents/booking-platform-aws/deploy/ec2-setup.sh
   ```
3. **Create `.env.production` (never committed to Git):**
   ```bash
   cp /opt/magnevents/booking-platform-aws/.env.example /opt/magnevents/booking-platform-aws/.env.production
   nano /opt/magnevents/booking-platform-aws/.env.production
   chmod 600 /opt/magnevents/booking-platform-aws/.env.production
   ```
4. **Update DNS A Record** at your existing DNS provider for **`aws.magnevents.in`** pointing to the EC2 Elastic IP (keep `magnevents.in` / `www.magnevents.in` untouched on Vercel until cutover).
5. **Provision Let's Encrypt HTTPS & Deploy:**
   ```bash
   cd /opt/magnevents/booking-platform-aws
   # Build locally on first bootstrap (or deploy via GitHub Actions once secrets are added)
   docker compose --env-file .env.production build nextjs
   sudo ./deploy/init-ssl.sh founder@magnevents.in aws.magnevents.in
   ```

---

## 4. GitHub Actions CI/CD Secrets & Variables

Configure these in **GitHub Repository Settings → Secrets and variables → Actions**:

- **Secrets:**
  - `EC2_HOST` — EC2 Elastic IP or SSH hostname
  - `EC2_USER` — `ubuntu`
  - `EC2_SSH_KEY` — Private SSH key matching EC2 key pair
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Variables:**
  - `ENABLE_AWS_EC2_DEPLOY` — Set to `true` after EC2 bootstrap is complete (while unset, CI still runs tests + ARM64 Docker build verification)
  - `NEXT_PUBLIC_SITE_URL` — `https://aws.magnevents.in` (switch to `https://www.magnevents.in` at final cutover)
  - `NEXT_PUBLIC_GA_MEASUREMENT_ID`
  - `NEXT_PUBLIC_GSC_VERIFICATION`
  - `NEXT_PUBLIC_R2_PUBLIC_URL`

---

## 5. Operations, Monitoring, Backups & Rollback

- **View Live Health Log:** `tail -n 50 /var/log/magnevents-health.log`
- **View Bot Audit Log & Sync:** `tail -n 50 /var/log/magnevents-nginx/bot_audit.log` and `tail -n 30 /var/log/magnevents-bot-sync.log`
- **Manual Crawler Sync:** `node /opt/magnevents/booking-platform-aws/scripts/sync-verified-crawlers.mjs`
- **Zero-Downtime / Auto-Rollback Deploy:** `./deploy/deploy.sh /tmp/image.tar.gz` (automatically restores `magnevents-booking:rollback` if `/api/health` fails)
- **Manual Rollback:** `/opt/magnevents/booking-platform-aws/deploy/rollback.sh`
- **Backups:** Database state lives in your existing managed Supabase PostgreSQL + Cloudflare R2 bucket. Back up `/opt/magnevents/booking-platform-aws/.env.production` securely offline and verify `/etc/letsencrypt/` renewal monthly (`sudo certbot renew --dry-run`).

---

## 6. Post-Cutover Verification Checklist

1. `curl -I http://magnevents.in` -> `301 Moved Permanently` to `https://magnevents.in/`
2. `curl -fsS https://magnevents.in/api/health` -> HTTP `200`, `{"status":"ok",...}`
3. Confirm booking form (`/api/contact`), AI search (`/api/ai-search`), and artist listings load cleanly with real client IP (`X-Real-IP`) preserved in Nginx logs.
4. Burst-test unverified `curl` against a public route (>10 rapid hits) -> triggers HTTP `429` with `Retry-After: 30`, while `/api/contact` and normal browser requests remain unrestricted.
5. Run **Google Search Console → URL Inspection → Test Live URL** on homepage, artist category, and city pages to confirm `Googlebot` crawls `200 OK`.
