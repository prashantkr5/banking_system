#!/usr/bin/env bash
set -euo pipefail

# Run Prisma migrations and regenerate client across all database-backed services.
# Usage: chmod +x scripts/migrate.sh && ./scripts/migrate.sh

SERVICES=(
  "auth-service"
  "customer-service"
  "account-service"
  "transfer-service"
  "ledger-service"
  "risk-service"
  "notification-service"
)

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Running Prisma migrations for all banking microservices..."

for SERVICE in "${SERVICES[@]}"; do
  SERVICE_DIR="${ROOT_DIR}/backend/services/${SERVICE}"
  echo ""
  echo "=== Migrating ${SERVICE} ==="

  if [ -f "${SERVICE_DIR}/prisma/schema.prisma" ]; then
    (
      cd "${SERVICE_DIR}"
      npx prisma db push --skip-generate || npx prisma migrate deploy
      npx prisma generate
    )
    echo "[OK] ${SERVICE} migrated successfully"
  else
    echo "[SKIP] ${SERVICE} has no Prisma schema"
  fi
done

echo ""
echo "All microservice database schemas are up to date."
