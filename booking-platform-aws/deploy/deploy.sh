#!/usr/bin/env bash
# ==============================================================================
# Magnevents AWS EC2 Production Deployment Script (With Automatic Rollback)
# Usage:
#   ./deploy/deploy.sh                   # Deploy using preloaded/latest image
#   ./deploy/deploy.sh /tmp/image.tar.gz # Load CI-built Docker image tarball & deploy
#   ./deploy/deploy.sh --build           # Fallback: build locally on EC2 & deploy
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${PROJECT_DIR}/.env.production"
IMAGE_NAME="magnevents-booking:latest"
ROLLBACK_IMAGE="magnevents-booking:rollback"
HEALTH_URL="http://127.0.0.1:3000/api/health"
ARG="${1:-}"

if [ ! -f "${ENV_FILE}" ]; then
  echo "ERROR: Missing ${ENV_FILE}. Copy .env.example and populate secrets before deploying."
  exit 1
fi

cd "${PROJECT_DIR}"

echo "[1/5] Preparing previous image rollback tag..."
if docker image inspect "${IMAGE_NAME}" >/dev/null 2>&1; then
  docker tag "${IMAGE_NAME}" "${ROLLBACK_IMAGE}"
  echo "Tagged previous image as ${ROLLBACK_IMAGE}."
fi

echo "[2/5] Loading or building application image..."
if [ -n "${ARG}" ] && [ "${ARG}" != "--build" ]; then
  if [ ! -f "${ARG}" ]; then
    echo "ERROR: Image archive not found at ${ARG}"
    exit 1
  fi
  echo "Loading CI-built Docker image from ${ARG}..."
  gunzip -c "${ARG}" | docker load
  rm -f "${ARG}"
elif [ "${ARG}" = "--build" ]; then
  echo "Building Docker image locally (--build specified)..."
  set -a
  # shellcheck disable=SC1090
  . "${ENV_FILE}"
  set +a
  docker compose --env-file "${ENV_FILE}" build nextjs
fi

echo "[3/5] Syncing verified crawler maps (non-fatal if offline)..."
if command -v node >/dev/null 2>&1; then
  node scripts/sync-verified-crawlers.mjs --quiet || echo "Warning: crawler sync skipped or failed; keeping existing Nginx geo files."
fi

echo "[4/5] Starting updated containers..."
docker compose --env-file "${ENV_FILE}" up -d --no-build --remove-orphans

echo "[5/5] Verifying Next.js health check (max 40s)..."
HEALTHY=0
for i in $(seq 1 20); do
  if docker exec magnevents-nextjs node -e "fetch('${HEALTH_URL}').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
    HEALTHY=1
    break
  fi
  sleep 2
done

if [ "${HEALTHY}" -ne 1 ]; then
  echo "CRITICAL: New deployment failed health checks. Initiating automatic rollback..."
  "${SCRIPT_DIR}/rollback.sh"
  exit 1
fi

# Verify Nginx configuration cleanly reloads
docker exec magnevents-nginx nginx -t
docker exec magnevents-nginx nginx -s reload

# Clean dangling layers only (keep rollback image!)
docker image prune -f >/dev/null 2>&1 || true

echo "Deployment succeeded cleanly at $(date -u +%Y-%m-%dT%H:%M:%SZ)."
