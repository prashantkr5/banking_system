#!/usr/bin/env bash
set -uo pipefail

# Check liveness health of all banking microservices
# Usage: chmod +x scripts/healthcheck.sh && ./scripts/healthcheck.sh

ENDPOINTS=(
  "auth-service:3001:/health/live"
  "customer-service:3002:/health/live"
  "account-service:3003:/health/live"
  "transfer-service:3004:/health/live"
  "ledger-service:3005:/health/live"
  "risk-service:3006:/health/live"
  "notification-service:3007:/health/live"
  "reconciliation-service:3008:/health"
)

echo "Checking service health..."
ALL_OK=true

for ENTRY in "${ENDPOINTS[@]}"; do
  IFS=':' read -r SERVICE PORT PATH_SUFFIX <<< "${ENTRY}"
  URL="http://localhost:${PORT}${PATH_SUFFIX}"
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${URL}" 2>/dev/null || echo "000")
  if [ "${STATUS}" = "200" ]; then
    echo "[UP]   ${SERVICE} (${URL})"
  else
    echo "[DOWN] ${SERVICE} (${URL}) — HTTP ${STATUS}"
    ALL_OK=false
  fi
done

if [ "${ALL_OK}" = false ]; then
  exit 1
fi
