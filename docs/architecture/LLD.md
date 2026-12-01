# Low-Level Design (LLD) — Service Internals & Data Schemas

## 1. Standard Layered Service Architecture

Every backend microservice follows a strict single-responsibility layering pattern:

```text
HTTP Request
   │
   ▼
Routes (Express Router + Zod validateRequest + JWT authenticate)
   │
   ▼
Controllers (HTTP request parsing & ApiResponse formatting ONLY)
   │
   ▼
Services (Business rules, Saga coordination, BigInt money math)
   │
   ▼
Repositories (Prisma ORM queries & SELECT ... FOR UPDATE locks)
   │
   ▼
PostgreSQL (Service-owned schema & constraints)
```

Shared cross-cutting primitives live in `@banking/shared` (`backend/shared/src/`):
- **Error Hierarchy (`errors/`)**: `AppError` base class extended by `BadRequestError` (400), `UnauthorizedError` (401), `ForbiddenError` (403), `NotFoundError` (404), `ConflictError` (409), `InsufficientFundsError` (422), and centralized Express `errorHandler`.
- **Money Utility (`utilities/`)**: `MoneyUtil.toMinorUnits()`, `MoneyUtil.format()`, and `MoneyUtil.validatePositive()`.

---

## 2. Microservice Schemas & Design

### 2.1 Auth Service (`backend/services/auth-service`)
- **Models**: `User` (`id`, `email`, `passwordHash`, `role`, `isActive`), `RefreshToken` (`id`, `tokenHash`, `userId`, `isRevoked`, `expiresAt`, `replacedByToken`).
- **Password Policy**: Zod enforces >= 8 chars, uppercase, lowercase, digit, and special character; hashed with `bcryptjs` (salt rounds: `12`).
- **Refresh Rotation & Reuse Detection**: Each `/v1/auth/refresh` hashes the incoming token (`SHA-256`), verifies `isRevoked === false`, issues a new token pair, and revokes the old row with `replacedByToken`. If a revoked token is presented, `revokeAllUserTokens(userId)` executes immediately.

### 2.2 Customer Service (`backend/services/customer-service`)
- **Models**: `Customer` (`id`, `userId`, `firstName`, `lastName`, `dateOfBirth`, `phoneNumber`, address fields, `kycStatus`), `CustomerAuditLog` (`action`, `changedBy`, `details`).
- **KYC Workflow**: Transitions across `PENDING` → `IN_REVIEW` → `VERIFIED` | `REJECTED`. Restricted to `ADMIN` and `TELLER` roles (`PATCH /v1/customers/:id/kyc`).

### 2.3 Account Service (`backend/services/account-service`)
```mermaid
erDiagram
    BankAccount ||--o{ AccountHold : "has active/settled holds"
    BankAccount ||--o{ BalanceHistory : "records mutations"
    BankAccount {
        uuid id PK
        string accountNumber UK
        uuid customerId
        enum accountType
        enum status
        string currency
        bigint balanceMinor
        bigint availableBalanceMinor
        int version
    }
    AccountHold {
        uuid id PK
        uuid accountId FK
        string referenceId UK
        bigint amountMinor
        enum status
    }
    BalanceHistory {
        uuid id PK
        uuid accountId FK
        bigint amountMinor
        bigint previousBalanceMinor
        bigint newBalanceMinor
        string operation
        string referenceId
    }
```
- **Concurrency Control**: `AccountRepository.findByIdWithLock(tx, id)` executes `SELECT * FROM "bank_accounts" WHERE "id" = $1 FOR UPDATE` inside `prisma.$transaction`, preventing concurrent double-spends.
- **Saga Primitives**:
  - `POST /v1/accounts/:id/reserve-funds`: Idempotent via `referenceId` unique constraint on `AccountHold`. Deducts `availableBalanceMinor` only.
  - `POST /v1/accounts/release-funds`: Compensation action restoring `availableBalanceMinor` and marking hold `RELEASED`.
  - `POST /v1/accounts/settle-debit`: Deducts `balanceMinor`, sets hold `SETTLED`, appends `TRANSFER_DEBIT` to `BalanceHistory`.
  - `POST /v1/accounts/:id/credit`: Idempotent via `BalanceHistory` check (`accountId + referenceId + operation`). Credits both `balanceMinor` and `availableBalanceMinor`.

### 2.4 Transfer Service (`backend/services/transfer-service`)
- **Models**: `Transfer`, `SagaStep`, `OutboxEvent`, `IdempotencyRecord`.
- **Idempotency Middleware (`middleware/idempotency.middleware.ts`)**: Checks Redis `idempotency:<key>` first, then PostgreSQL `IdempotencyRecord` before allowing transfer execution.
- **Transactional Outbox (`outbox/outbox.processor.ts`)**: Polls `OutboxEvent` rows with `status = PENDING` every `3000ms` and publishes to Kafka.

### 2.5 Ledger Service (`backend/services/ledger-service`)
- **Models**: `LedgerTransaction` (`transferId` unique), `LedgerEntry` (`entryType`: `DEBIT` | `CREDIT`, `amountMinor`).
- **Immutability**: Only `create` and `find` operations exist; no `update` or `delete` methods exist in `LedgerRepository`.
- **Audit Verification (`GET /v1/ledger/audit/verify-balance/:transferId`)**: Sums `DEBIT` and `CREDIT` entries and verifies `sum(DEBIT) === sum(CREDIT)`.

### 2.6 Risk Service (`backend/services/risk-service`)
- **Rules (`RiskService.evaluateTransaction`)**:
  1. **Single Transfer Limit**: `amountMinor <= MAX_SINGLE_TRANSFER_CENTS` (default `2500000` = \$25,000.00).
  2. **Daily Cumulative Limit**: `dailyTotal + amountMinor <= MAX_DAILY_TRANSFER_CENTS` (default `5000000` = \$50,000.00).
  3. **Velocity Limit**: `dailyVelocity.transferCount < 15` transfers per UTC day.
- Logs every decision in `RiskEvaluation` and atomically increments `DailyAccountVelocity` when approved.

### 2.7 Notification & Reconciliation Services
- **Notification Service**: Subscribes to `transfer.completed`, `transfer.failed`, `account.created`, and `notification.requested`. Deduplicates via `eventId` in `NotificationLog` and routes persistent failures into `FailedNotificationDLQ`.
- **Reconciliation Service**: Stateless Express + KafkaJS consumer (`banking-reconciliation-group`) consuming `transfer.completed` and verifying double-entry balance parity via `GET /v1/ledger/audit/verify-balance/:transferId`.

---

## 3. API Contracts Reference

| Endpoint | Request Payload / Headers | Success Response |
| :--- | :--- | :--- |
| `POST /v1/auth/register` | `{ email, password, role? }` | `201` `{ user, tokens }` |
| `POST /v1/auth/login` | `{ email, password }` | `200` `{ user, tokens }` |
| `POST /v1/customers` | `{ firstName, lastName, dateOfBirth, phoneNumber, street, city, postalCode, country }` | `201` `{ customer }` |
| `POST /v1/accounts` | `{ customerId, accountType, currency, initialDeposit }` | `201` `{ account }` |
| `POST /v1/transfers` | Header `x-idempotency-key` + `{ sourceAccountId, destinationAccountId, amount, currency, description? }` | `200` `{ transfer }` |
| `GET /v1/ledger/transactions/:transferId` | Bearer JWT | `200` `{ transaction }` |
| `GET /v1/notifications` | Bearer JWT, `?page=1&limit=20` | `200` `{ notifications }` |
