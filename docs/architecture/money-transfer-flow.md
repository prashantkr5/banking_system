# Money Transfer Workflow & Distributed Consistency Guarantees

## 1. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Gateway as Nginx / Kong
    participant Transfer as Transfer Service
    participant Redis
    participant Risk as Risk Service
    participant Account as Account Service
    participant Ledger as Ledger Service
    participant Outbox as Outbox Poller
    participant Kafka
    participant Consumers as Notification & Reconciliation

    Client->>Gateway: POST /v1/transfers (Bearer JWT, x-idempotency-key)
    Gateway->>Transfer: Forward request + x-correlation-id
    Transfer->>Transfer: Authenticate JWT & Zod validate payload
    Transfer->>Redis: Check idempotency:<key>
    alt Duplicate Key Found
        Redis-->>Transfer: Cached HTTP response
        Transfer-->>Client: 200 OK (Cached Result)
    end

    Transfer->>Transfer: Create Transfer (PENDING)
    Transfer->>Risk: POST /v1/risk/evaluate
    Risk-->>Transfer: Approved (or Rejected -> Abort)

    Transfer->>Account: POST /v1/accounts/:src/reserve-funds
    Note over Account: SELECT ... FOR UPDATE + Hold ACTIVE
    Account-->>Transfer: Funds Reserved

    Transfer->>Ledger: POST /v1/ledger/transactions
    Note over Ledger: Atomic DEBIT + CREDIT entries
    Ledger-->>Transfer: Double-Entry Posted

    Transfer->>Account: POST /v1/accounts/settle-debit
    Account-->>Transfer: Debit Settled (balanceMinor reduced)

    Transfer->>Account: POST /v1/accounts/:dst/credit
    Account-->>Transfer: Destination Credited

    rect rgb(235, 248, 240)
        Note over Transfer: Single Local ACID Transaction
        Transfer->>Transfer: Update Transfer -> COMPLETED
        Transfer->>Transfer: Insert OutboxEvent (transfer.completed)
    end
    Transfer-->>Client: 200 OK { transfer }

    loop Every 3 seconds
        Outbox->>Kafka: Publish PENDING OutboxEvent
    end
    Kafka-->>Consumers: Deliver transfer.completed
    Consumers->>Ledger: Reconciliation verifies DEBIT == CREDIT
```

---

## 2. Transfer & Saga State Lifecycle

`Transfer.status` transitions through:
- `PENDING`: Initial row created after idempotency lock acquisition.
- `COMPLETED`: All 5 remote Saga steps succeeded and the `OutboxEvent` was committed atomically.
- `FAILED`: An unrecoverable error or risk rejection occurred; any active hold was compensated (`COMPENSATE_RELEASE_FUNDS`).

Each remote operation writes an audit row in `SagaStep` with status `PENDING` → `COMPLETED` | `FAILED` | `COMPENSATED`.

---

## 3. Failure Scenarios & Compensation Matrix

Because distributed calls span independent PostgreSQL databases, AegisBank implements **Backward Recovery (Compensation)** rather than blocking 2-Phase Commit:

| Failure Point | System State Before Failure | Compensation Action | Final State |
| :--- | :--- | :--- | :--- |
| **Step 1: Risk Evaluation** | No balances or ledger mutated | None needed | `Transfer = FAILED`, `transfer.failed` outbox |
| **Step 2: Reserve Funds** | Insufficient funds or locked account | None needed (reservation rolled back locally) | `Transfer = FAILED`, `transfer.failed` outbox |
| **Step 3: Record Ledger** | Source `availableBalanceMinor` held | Call `POST /v1/accounts/release-funds` to restore `availableBalanceMinor` & mark hold `RELEASED` | `Transfer = FAILED`, `COMPENSATE_RELEASE_FUNDS`, `transfer.failed` |
| **Step 4/5: Settle or Credit** | Hold active on source account | Release hold via `/release-funds`, log critical compensation alert if settle already occurred for manual/reconciliation intervention | `Transfer = FAILED`, `transfer.failed` outbox |

---

## 4. Idempotency & Duplicate Prevention

1. **API Layer (`checkIdempotency`)**: Clients must supply `x-idempotency-key` (>= 8 chars). Redis stores the serialized response for 24h (`86400s`), backed by a unique `IdempotencyRecord` table in `banking_transfer`.
2. **Account Service Hold Layer**: `AccountHold.referenceId` (`transferId`) is unique. Retrying `reserveFunds` when `ACTIVE` returns `ALREADY_RESERVED` without double-deducting.
3. **Account Service Credit Layer**: `creditAccount` checks `BalanceHistory` for `(accountId, referenceId, operation)` before applying a credit.
4. **Ledger Layer**: `LedgerTransaction.transferId` is unique; duplicate `recordTransaction` calls return the existing transaction.
5. **Kafka Consumer Layer**: `NotificationLog.eventId` prevents sending duplicate notifications upon at-least-once Kafka redelivery.

---

## 5. Transactional Outbox Pattern

Dual-writing to PostgreSQL and Kafka directly can leave the database committed while Kafka publishing fails (or vice versa). `TransferSagaOrchestrator` eliminates dual-write drift by persisting `OutboxEvent` rows inside the exact same `prisma.$transaction` that updates `Transfer.status = COMPLETED` (or `FAILED`). `OutboxProcessor` polls `PENDING` events asynchronously every 3 seconds and marks them `PUBLISHED` only after `producer.send()` succeeds.
