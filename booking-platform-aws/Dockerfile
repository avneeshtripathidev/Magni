# ==============================================================================
# Stage 1: Install dependencies
# Supports linux/arm64 (EC2 t4g.small) and linux/amd64 (t3.micro / t3.small)
# ==============================================================================
FROM node:20-bookworm-slim AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund

# ==============================================================================
# Stage 2: Build standalone Next.js production bundle
# Public NEXT_PUBLIC_* variables are passed as build args; secrets are NEVER baked
# ==============================================================================
FROM node:20-bookworm-slim AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_SITE_URL=https://www.magnevents.in
ARG NEXT_PUBLIC_FRONTEND_URL=https://www.magnevents.in
ARG NEXT_PUBLIC_APP_URL=https://www.magnevents.in
ARG NEXT_PUBLIC_ADMIN_URL=https://admin.magnevents.in
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_R2_PUBLIC_URL
ARG NEXT_PUBLIC_CLOUDFLARE_BASE_URL
ARG NEXT_PUBLIC_ADMIN_PHONE

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=1536"
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_FRONTEND_URL=${NEXT_PUBLIC_FRONTEND_URL}
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
ENV NEXT_PUBLIC_ADMIN_URL=${NEXT_PUBLIC_ADMIN_URL}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}
ENV NEXT_PUBLIC_R2_PUBLIC_URL=${NEXT_PUBLIC_R2_PUBLIC_URL}
ENV NEXT_PUBLIC_CLOUDFLARE_BASE_URL=${NEXT_PUBLIC_CLOUDFLARE_BASE_URL}
ENV NEXT_PUBLIC_ADMIN_PHONE=${NEXT_PUBLIC_ADMIN_PHONE}

RUN npm run build

# ==============================================================================
# Stage 3: Minimal non-root runtime image
# ==============================================================================
FROM node:20-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
RUN mkdir -p /app/data/seo/sitemaps && chown -R nextjs:nodejs /app/data

USER nextjs

EXPOSE 3000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "mkdir -p /app/data/seo/sitemaps && cp -n /app/public/sitemaps/*.xml* /app/data/seo/sitemaps/ 2>/dev/null || true; cp -u /app/data/seo/sitemaps/*.xml* /app/public/sitemaps/ 2>/dev/null || true; [ -f /app/data/seo/sitemap.xml ] && cp -u /app/data/seo/sitemap.xml* /app/public/ 2>/dev/null || true; exec node server.js"]
