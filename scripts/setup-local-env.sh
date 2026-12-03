#!/usr/bin/env bash
set -euo pipefail

# Creates a local .env for every backend service from its .env.example.
#  - NEVER overwrites an existing .env
#  - Generates fresh 96-char JWT secrets (shared by all services so tokens issued by
#    auth-service verify everywhere). Secrets are never printed.
# Usage: bash scripts/setup-local-env.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
JWT_SECRET="$(openssl rand -hex 48)"
JWT_REFRESH_SECRET="$(openssl rand -hex 48)"

for DIR in "${ROOT_DIR}"/backend/services/*/; do
  SERVICE="$(basename "${DIR}")"
  TARGET="${DIR}.env"
  EXAMPLE="${DIR}.env.example"

  if [ -f "${TARGET}" ]; then
    echo "[skip]    ${SERVICE}/.env already exists"
    continue
  fi

  if [ -s "${EXAMPLE}" ]; then
    cp "${EXAMPLE}" "${TARGET}"
  else
    # reconciliation-service ships an empty template; defaults come from env.ts
    printf 'PORT=3008\nNODE_ENV=development\nKAFKA_BROKERS=localhost:9092\nKAFKA_GROUP_ID=banking-reconciliation-group\nLEDGER_SERVICE_URL=http://localhost:3005\n' > "${TARGET}"
  fi

  # Portable in-place replace (works on macOS and Linux)
  sed -e "s|^JWT_SECRET=.*|JWT_SECRET=${JWT_SECRET}|" \
      -e "s|^JWT_REFRESH_SECRET=.*|JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}|" \
      "${TARGET}" > "${TARGET}.tmp" && mv "${TARGET}.tmp" "${TARGET}"
  chmod 600 "${TARGET}"
  echo "[created] ${SERVICE}/.env"
done

# Frontend (no secrets — VITE_* values are public)
if [ ! -f "${ROOT_DIR}/frontend/.env" ]; then
  cp "${ROOT_DIR}/frontend/.env.example" "${ROOT_DIR}/frontend/.env"
  echo "[created] frontend/.env"
else
  echo "[skip]    frontend/.env already exists"
fi
