# High-Level Design (HLD) — AegisBank Microservices Platform

## 1. System Overview

AegisBank is designed as a distributed, event-driven banking platform composed of eight independently deployable TypeScript microservices behind an Nginx perimeter and Kong API Gateway. Each stateful microservice owns a dedicated logical PostgreSQL database, prohibiting cross-database joins or direct table sharing.

```mermaid
flowchart TB
    subgraph Perimeter["Edge & API Gateway"]
        User[Client / Browser]
        Nginx["Nginx Reverse Proxy (:80)"]
        Kong["Kong API Gateway DB-less (:8000)"]
        SPA["React + Vite Frontend (:3000)"]
    end

    subgraph Core["Core Banking Microservices"]
        Auth["Auth Service (:3001)"]
        Cust["Customer Service (:3002)"]
        Acct["Account Service (:3003)"]
        Xfer["Transfer Service (:3004)"]
        Ledger["Ledger Service (:3005)"]
        Risk["Risk Service (:3006)"]
    end

    subgraph Async["Event-Driven Consumers"]
        Notif["Notification Service (:3007)"]
        Recon["Reconciliation Service (:3008)"]
    end

    subgraph Data["Data & Messaging Infrastructure"]
        PG[("PostgreSQL 17\n7 Service DBs")]
        Redis[("Redis 7\nCache & Idempotency")]
        Kafka[("Apache Kafka\nKRaft Mode")]
    end

    subgraph Obs["Observability"]
        Prom["Prometheus (:9090)"]
        Graf["Grafana (:3001)"]
    end

    User --> Nginx
    Nginx --> SPA
    Nginx --> Kong
    Kong --> Auth & Cust & Acct & Xfer & Ledger & Risk & Notif

    Xfer -->|1. Risk Eval| Risk
    Xfer -->|2/4/5. Hold/Settle/Credit| Acct
    Xfer -->|3. Double-Entry Post| Ledger

    Acct -->|account.created| Kafka
    Xfer -->|Outbox Poller| Kafka
    Kafka --> Notif
    Kafka --> Recon
    Recon -->|Verify Balance| Ledger

    Auth & Cust & Acct & Xfer & Ledger & Risk & Notif --> PG
    Auth & Xfer & Risk --> Redis
    Graf --> Prom
    Prom --> Core & Async
```

---

## 2. Service Responsibilities Matrix

| Service | Bounded Context | Database | Inbound Interfaces | Outbound Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **Auth Service** | Identity, JWTs, RBAC | `banking_auth` | REST (`/v1/auth`) | PostgreSQL, Redis |
| **Customer Service** | Profiles, KYC Compliance | `banking_customer` | REST (`/v1/customers`) | PostgreSQL |
| **Account Service** | Balances, Holds, Locking | `banking_account` | REST (`/v1/accounts`) | PostgreSQL, Kafka (`account.created`) |
| **Transfer Service** | Money Movement Saga | `banking_transfer` | REST (`/v1/transfers`) | PostgreSQL, Redis, Risk, Account, Ledger, Kafka |
| **Ledger Service** | Immutable Double-Entry Journal | `banking_ledger` | REST (`/v1/ledger`) | PostgreSQL |
| **Risk Service** | Fraud Limits & Velocity | `banking_risk` | REST (`/v1/risk`) | PostgreSQL, Redis |
| **Notification Service** | Customer Alerts & DLQ | `banking_notification` | REST (`/v1/notifications`), Kafka | PostgreSQL |
| **Reconciliation Service** | Ledger Invariant Auditing | *None (Stateless)* | REST (`/reports`), Kafka | Ledger Service |

---

## 3. Communication Patterns

### Synchronous REST (Saga Orchestration)
Real-time money movement requires deterministic step-by-step confirmation before telling the customer a transfer succeeded. `TransferService` orchestrates `RiskService`, `AccountService`, and `LedgerService` synchronously over HTTP inside the private `banking-internal-net` Docker bridge network using the `x-internal-service: banking-internal-mesh` trust header and strict timeouts (`5000ms`).

### Asynchronous Event Streaming (Apache Kafka — KRaft)
Side-effect domains (notifications, financial reconciliation) are decoupled from the critical transfer path via Kafka topics defined in `@banking/shared`:

```mermaid
flowchart LR
    Acc[Account Service] -->|account.created| K((Kafka Broker))
    Xfer[Transfer Outbox Processor] -->|transfer.completed / transfer.failed| K
    K -->|group: notification| Notif[Notification Consumer]
    K -->|group: reconciliation| Recon[Reconciliation Consumer]
    Notif -->|on failure| DLQ[(FailedNotificationDLQ Table)]
```

---

## 4. Infrastructure & Perimeter Architecture

1. **Nginx (`infrastructure/nginx/nginx.conf`)**: Single edge entry point on port `80`. Proxies `/api/*` to Kong (`http://kong:8000/`) and web traffic `/` to the React SPA (`http://frontend:3000`). Supports gzip compression and extended proxy read timeouts (`90s`).
2. **Kong API Gateway (`infrastructure/kong/kong.yml`)**: Declarative DB-less routing for all `/v1/*` routes with per-service local rate limiting (60–120 req/min), global CORS allowing `x-idempotency-key` and `x-correlation-id`, and automated UUID `correlation-id` injection.
3. **PostgreSQL 17 (`infrastructure/postgres/init-multiple-dbs.sh`)**: Provisions `banking_auth`, `banking_customer`, `banking_account`, `banking_transfer`, `banking_ledger`, `banking_risk`, and `banking_notification` at initialization.
4. **Redis 7 (`infrastructure/redis/redis.conf`)**: Password-protected cache and fast idempotency store with AOF persistence enabled.

---

## 5. Security & Data Ownership Principles

- **Database Isolation**: Zero cross-database foreign keys or queries. Services interact exclusively via APIs or Kafka events.
- **Exact Financial Precision**: Monetary amounts are represented internally as `BigInt` minor units (e.g., cents/paise) across PostgreSQL and Node.js services — floating-point arithmetic is avoided in storage and ledger calculations.
- **Authentication & Token Hygiene**: Short-lived JWT access tokens (`15m`) paired with opaque refresh tokens stored as SHA-256 hashes. Refresh token replay immediately revokes all active tokens for that user.
- **Observability**: Every service exposes Prometheus metrics on `/metrics` via `prom-client` and emits Winston structured JSON logs tagged with `x-correlation-id`.
