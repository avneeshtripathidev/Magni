#!/usr/bin/env bash
# ==============================================================================
# Magnevents Rollback Script
# Restores the previous Docker image tag (magnevents-booking:rollback)
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${PROJECT_DIR}/.env.production"
IMAGE_NAME="magnevents-booking:latest"
ROLLBACK_IMAGE="magnevents-booking:rollback"
HEALTH_URL="http://127.0.0.1:3000/api/health"

if ! docker image inspect "${ROLLBACK_IMAGE}" >/dev/null 2>&1; then
  echo "ERROR: No ${ROLLBACK_IMAGE} image exists to roll back to."
  exit 1
fi

cd "${PROJECT_DIR}"
echo "Restoring ${ROLLBACK_IMAGE} -> ${IMAGE_NAME}..."
docker tag "${ROLLBACK_IMAGE}" "${IMAGE_NAME}"
docker compose --env-file "${ENV_FILE}" up -d --no-build nextjs

for i in $(seq 1 15); do
  if docker exec magnevents-nextjs node -e "fetch('${HEALTH_URL}').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
    echo "ROLLBACK SUCCESSFUL: Previous version is live and healthy."
    exit 0
  fi
  sleep 2
done

echo "ERROR: Rollback container did not become healthy in time. Inspect logs: docker compose logs -n 100 nextjs"
exit 1
