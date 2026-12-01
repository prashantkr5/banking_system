# AegisBank — Production-Style Banking Management System

A microservices-based digital banking platform engineered with **TypeScript**, **Node.js/Express**, **Prisma ORM**, **PostgreSQL**, **Redis**, **Apache Kafka (KRaft)**, **Kong API Gateway**, **Nginx**, **Prometheus/Grafana**, and a **React + Vite + Tailwind CSS** portal.

---

## Architecture Overview

```mermaid
flowchart LR
    Client[Web Browser / API Client] --> Nginx[Nginx Reverse Proxy :80]
    Nginx -->|"/"| Frontend[React SPA :3000]
    Nginx -->|"/api/*"| Kong[Kong API Gateway :8000]

    Kong -->|/v1/auth| Auth[Auth Service :3001]
    Kong -->|/v1/customers| Customer[Customer Service :3002]
    Kong -->|/v1/accounts| Account[Account Service :3003]
    Kong -->|/v1/transfers| Transfer[Transfer Service :3004]
    Kong -->|/v1/ledger| Ledger[Ledger Service :3005]
    Kong -->|/v1/risk| Risk[Risk Service :3006]
    Kong -->|/v1/notifications| Notification[Notification Service :3007]

    Transfer -->|Sync Saga REST| Risk
    Transfer -->|Sync Saga REST| Account
    Transfer -->|Sync Saga REST| Ledger

    Transfer -->|Outbox Poller| Kafka[(Apache Kafka KRaft :9092)]
    Account -->|account.created| Kafka
    Kafka --> Notification
    Kafka --> Reconciliation[Reconciliation Service :3008]
    Reconciliation -->|Audit Verify| Ledger

    Auth & Customer & Account & Transfer & Ledger & Risk & Notification --> PG[(PostgreSQL Multi-DB :5432)]
    Auth & Account & Transfer & Risk --> Redis[(Redis :6379)]
    Prometheus[Prometheus :9090] -->|/metrics| Auth & Customer & Account & Transfer & Ledger & Risk & Notification & Reconciliation
    Grafana[Grafana :3001] --> Prometheus
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, TanStack React Query v5, Axios |
| **Backend Services** | Node.js 20, TypeScript, Express.js, Zod validation, `@banking/shared` workspace |
| **Persistence** | PostgreSQL 17 (isolated DB per microservice), Prisma ORM v6 |
| **Caching & Locks** | Redis 7 (session invalidation, idempotency cache, rate limiting) |
| **Event Streaming** | Apache Kafka in KRaft mode (`kafkajs`), Transactional Outbox Pattern, DLQ |
| **Gateway & Proxy** | Nginx reverse proxy (`:80`), Kong 3.9 declarative DB-less API Gateway (`:8000`) |
| **Security** | JWT access tokens, rotating SHA-256 refresh tokens with reuse detection, bcrypt, Helmet, CORS, RBAC |
| **Observability** | Prometheus (`prom-client` `/metrics`), Grafana, Winston structured JSON logs, Correlation IDs |
| **Testing & CI** | Jest, ts-jest, Supertest, GitHub Actions |

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **Docker** and **Docker Compose** (v2)

---

## Quick Start (Docker Compose)

1. **Clone and configure environment variables**
   ```bash
   cp .env.example .env
   ```

2. **Build and launch the full stack**
   ```bash
   docker compose up -d --build
   ```

3. **Run Prisma database migrations across all 7 database-backed services**
   ```bash
   bash scripts/migrate.sh
   ```

4. **Check service health**
   ```bash
   bash scripts/healthcheck.sh
   ```

5. **Seed sample customer, accounts, and initial balances (optional)**
   ```bash
   npx tsx scripts/seed.ts
   ```

6. **Access the platform**
   - **Banking Portal UI (via Nginx)**: http://localhost
   - **Frontend direct**: http://localhost:3000
   - **Kong API Gateway**: http://localhost:8000
   - **Prometheus**: http://localhost:9090
   - **Grafana**: http://localhost:3001

---

## Service Ports & Database Ownership

| Service | Port | Owned Database | Primary Responsibility |
| :--- | :--- | :--- | :--- |
| `auth-service` | `3001` | `banking_auth` | Registration, login, JWT issuance, refresh token rotation, RBAC |
| `customer-service` | `3002` | `banking_customer` | Customer profiles, KYC status workflow, audit logs |
| `account-service` | `3003` | `banking_account` | Bank accounts, `BigInt` minor-unit balances, `FOR UPDATE` locks, holds |
| `transfer-service` | `3004` | `banking_transfer` | Idempotent transfers, Saga coordinator, Transactional Outbox |
| `ledger-service` | `3005` | `banking_ledger` | Immutable double-entry bookkeeping (`DEBIT` / `CREDIT`), balance audit |
| `risk-service` | `3006` | `banking_risk` | Single limit (\$25k), daily limit (\$50k), daily velocity (15/day) |
| `notification-service` | `3007` | `banking_notification` | Kafka consumer, idempotent notifications, Dead Letter Queue |
| `reconciliation-service` | `3008` | *Stateless* | Consumes `transfer.completed`, verifies ledger invariants |

---

## API Endpoints Summary (via Kong `:8000` or Nginx `/api`)

- **Auth (`/v1/auth`)**: `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `GET /validate`
- **Customers (`/v1/customers`)**: `POST /`, `GET /me`, `GET /` (staff), `GET /:id`, `PUT /:id`, `PATCH /:id/kyc` (admin/teller)
- **Accounts (`/v1/accounts`)**: `POST /`, `GET /:id`, `GET /customer/:customerId`, `GET /:id/history`, internal Saga primitives (`/:id/reserve-funds`, `/release-funds`, `/settle-debit`, `/:id/credit`)
- **Transfers (`/v1/transfers`)**: `POST /` (requires `x-idempotency-key`), `GET /history`, `GET /:id`
- **Ledger (`/v1/ledger`)**: `POST /transactions`, `GET /transactions/:transferId`, `GET /accounts/:accountId/entries`, `GET /audit/verify-balance/:transferId`
- **Risk (`/v1/risk`)**: `POST /evaluate`, `GET /rules`, `GET /evaluations`
- **Notifications (`/v1/notifications`)**: `GET /`, `GET /dlq` (admin)

---

## Local Development & Testing

```bash
# Install workspace dependencies
npm install

# Build shared contracts, errors, events, logger, and utilities
npm run build --workspace=backend/shared

# Run unit & integration tests
npm run test --workspace=backend/services/auth-service
npm run test --workspace=backend/services/account-service
npm run test --workspace=backend/services/transfer-service
```

---

## Architecture Deep Dives

- [High-Level Design (HLD)](docs/architecture/HLD.md)
- [Low-Level Design (LLD)](docs/architecture/LLD.md)
- [Money Transfer Workflow & Saga Guarantees](docs/architecture/money-transfer-flow.md)

## License

MIT
