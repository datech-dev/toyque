# Architecture — Ruha Aura

## 1. System Overview
Ruha Aura is an omnichannel retail operations platform and D2C e-commerce system built on Next.js. It operates as a modular layered monolith connecting a high-conversion customer storefront with backoffice operations:
* **Public D2C Storefront (`src/app/(storefront)`)**: Customer catalogue, age-filtered search, structured variant selection, reactive shopping cart, express checkout, self-service tracking, and WhatsApp order enquiry.
* **Internal Retail ERP & Operations Hub (`src/app/(dashboard)`)**: Central multi-channel order ingestion, variant-level stock concurrency engine, thermal barcode generation, scan-to-pack dispatch verification, single-tender POS billing, contribution profit analytics, and consent-governed WhatsApp automation.

---

## 2. Architecture Pattern
* **Pattern**: **Modular Layered Monolith** using Next.js App Router.
* **Reason**: 
  - Prevents distributed transaction failure modes and latency across microservices for a finished-goods retail business.
  - Enforces atomic stock allocation and strict consistency across multi-channel sales via PostgreSQL row-level locks and transactional boundaries.
  - Colocates React Server Components (RSC) for fast server-rendered storefront pages with Server Actions for authenticated mutations.

---

## 3. Technology Stack (Exact Installed Versions from Lockfile)

All versions are strictly resolved from `package-lock.json` with zero version ranges or approximations:

| Layer | Package / Technology | Exact Resolved Version | Role in Ruha Aura |
| :--- | :--- | :--- | :--- |
| **Framework** | `next` | `16.3.4` | App Router, Server Actions, Route Handlers |
| **UI Library** | `react` / `react-dom` | `19.2.8` | Core component architecture |
| **Language** | `typescript` | `5.9.3` | Strict type safety across database and UI |
| **Database** | PostgreSQL | `16` | ACID relational database with row-level locking |
| **ORM** | `prisma` / `@prisma/client` | `6.19.3` | Schema migrations, typed queries, transactions |
| **Authentication** | `next-auth` | `5.0.0-beta.32` | JWT session management with server-side RBAC |
| **Password Hashing** | `bcryptjs` | `3.0.3` | Secure password hashing for staff accounts |
| **Styling** | `tailwindcss` / `@tailwindcss/postcss` | `4.3.3` | Utility-first styling with design system tokens |
| **Component Primitives** | `@base-ui/react` | `1.7.0` | Accessible headless UI controls |
| **State / Query** | `@tanstack/react-query` | `5.102.8` | Client-side cache & background revalidation |
| **Form Handling** | `react-hook-form` / `@hookform/resolvers` | `7.87.0` / `5.9.1` | Form state, client validation |
| **Schema Validation** | `zod` | `4.5.4` | Runtime input validation on all Server Actions |
| **Icons** | `lucide-react` | `1.39.0` | Clean, lightweight SVG interface icons |
| **Charts** | `recharts` | `3.10.1` | Financial analytics & contribution margin graphs |
| **CSV Engine** | `papaparse` / `@types/papaparse` | `5.7.0` / `5.5.2` | Amazon/Meesho bulk CSV order parsing |
| **Notifications UI** | `sonner` | `2.0.8` | Toast notifications for POS & warehouse packing |
| **Unit Testing** | `vitest` / `@testing-library/react` | `4.1.11` / `16.3.3` | Automated unit and integration testing |

---

## 4. System Components & Boundaries

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                           PRESENTATION LAYER                                           │
│       Storefront RSC & Client Components                 │           Dashboard ERP & POS UI            │
└────────────────────────────────┬───────────────────────────────────────────────────┬───────────────────┘
                                 │                                                   │
                                 ▼                                                   ▼
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                           APPLICATION LAYER                                            │
│        Next.js Server Actions (Mutations)                │         API Route Handlers (Ingestion)      │
│     - Checkout & Cart Actions                            │      - /api/webhooks/payment                │
│     - Packing & Dispatch Actions                         │      - /api/webhooks/whatsapp               │
│     - Barcode & POS Actions                              │      - /api/orders/csv-ingest               │
└────────────────────────────────┬───────────────────────────────────────────────────▲───────────────────┘
                                 │                                                   │
                                 ▼                                                   │ Incoming Webhooks
┌────────────────────────────────────────────────────────────────────────┐           │
│                          DOMAIN SERVICES                               │           │
│  - OrderService          - InventoryService       - ProfitabilityService│          │
│  - BarcodeService        - WhatsAppService        - StorefrontService   │          │
│  - PosService                                                          │          │
└────────────────────────────────┬───────────────────────────────────────┘           │
                                 │ Writes outbox jobs within DB Tx                   │
                                 ▼                                                   │
┌────────────────────────────────────────────────────────────────────────┐           │
│                       PERSISTENCE LAYER (PostgreSQL 16)                │           │
│  - product_variants (Row Locks)         - orders & order_items         │           │
│  - webhook_events (Idempotency)         - outbox_jobs (Durable Queue)  │           │
└────────────────────────────────┬───────────────────────────────────────┘           │
                                 │ Polls Jobs (Atomic CTE SKIP LOCKED)               │
                                 ▼                                                   │
┌────────────────────────────────────────────────────────────────────────┐           │
│              DEDICATED BACKGROUND WORKER (PM2 Node.js Daemon)          │           │
│  - RESERVATION_EXPIRY Worker            - PAYMENT_RECONCILIATION Worker│           │
│  - WHATSAPP_CONFIRMATION / DISPATCH     - WHATSAPP_COMMUNITY_INVITE    │           │
└────────────────────────────────┬───────────────────────────────────────┘           │
                                 │ Calls External Adapters                           │
                                 ▼                                                   │
┌────────────────────────────────────────────────────────────────────────┐           │
│                         EXTERNAL GATEWAYS & APIS                       │           │
│  - Payment Gateway (Razorpay/Cashfree/PhonePe) ────────────────────────────────────┘
│  - Meta WhatsApp Cloud & Instagram Graph API (EAA & IGAA tokens)       │
│  - Amazon India SP-API (LWA OAuth 2.0 + /api/webhooks/amazon)          │
│  - Meesho Supplier Partner API (/api/webhooks/meesho & CSV fallback)   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Architectural Data Flows

### A. Complete Storefront Order & Stock Lifecycle

#### Stage 1: Checkout Initiation & Payment Method Branching
1. The customer reviews their cart and clicks **"Proceed to Checkout"**.
2. Client submits the order payload: shipping address, phone number, line items (variant IDs and quantities), payment method (`ONLINE_GATEWAY` vs. `COD`), and two distinct **unchecked-by-default** WhatsApp consent flags.
3. Server Action validates the payload shape against a strict Zod schema.
4. **Branching Point**:
   - If **Online Payment**: Proceeds to **Stage 2** (Soft-Hold Reservation).
   - If **Cash on Delivery (COD)**: Bypasses Stage 2 entirely and proceeds directly to **Stage 3B** (Direct Allocation).

#### Stage 2: 15-Minute Soft-Hold Reservation for Online Orders (`Available` $\rightarrow$ `Reserved`)
1. Within a single PostgreSQL transaction, the system sorts variant IDs deterministically and executes `SELECT ... FOR UPDATE` row locks.
2. The system checks that `available_quantity >= requested_qty` for **all** requested items (all-or-nothing).
3. If valid, the system decrements `available_quantity` by the requested quantity, increments `reserved_quantity`, and sets `reserved_until = NOW() + INTERVAL '15 minutes'`.
4. The order is created in database status `PENDING`. The customer is redirected to the payment gateway checkout.

#### Stage 3A: Server-Side Cryptographic Payment Verification (Online Orders)
1. When the customer completes payment, the payment gateway issues an authenticated webhook callback and redirects the browser to the confirmation page.
2. **Security Rule**: The browser client is **never** trusted to verify or confirm payments.
3. The server independently verifies the gateway payload by validating the cryptographic HMAC-SHA256 signature using the server's private webhook secret, or performs a direct server-to-server REST API verification against the gateway.
4. The server validates that the captured amount matches `orders.amount_due` and currency is `INR`. If mismatch occurs, the webhook is flagged as `FAILED` for fraud investigation, without confirming the order.

#### Stage 3B: Cash on Delivery (COD) Direct Allocation Flow
1. For COD orders, stock is never placed into a temporary soft hold.
2. Inside a single atomic transaction:
   - System locks variant rows under `SELECT ... FOR UPDATE` and verifies `available_quantity >= requested_qty`.
   - Stock moves directly from `available_quantity -= qty` to `allocated_quantity += qty`.
   - The order is created directly in status `CONFIRMED` with `orders.payment_status = 'UNPAID_COD'`.
   - A payment record is created in `payments` with `provider: "COD"`, `status: "PENDING"`, and `amount = orders.amount_due`.
   - If the customer granted transactional consent, a `WHATSAPP_CONFIRMATION` job is inserted into `outbox_jobs` within this same allocation transaction.
3. **Bypass Rule**: COD orders bypass Stage 4 completely and proceed directly to **Stage 5** (Warehouse Scan-to-Pack).
4. **Subsequent COD Payment Collection**:
   - When the courier collects cash or customer pays via delivery UPI, courier delivery webhook or warehouse staff updates `payments.status` to `PAID` (recording `provider_transaction_id`) and updates `orders.payment_status` to `PAID`.

#### Stage 4: Atomic Allocation & Outbox Enqueue (Online Orders)
1. Inside a single atomic transaction:
   - **Concurrency Guard**: Lock the `Order` row (`SELECT ... FROM orders WHERE id = :id FOR UPDATE`) to ensure the reservation has not been touched by the expiry worker.
   - The order status updates from `PENDING` $\rightarrow$ `CONFIRMED`.
   - The payment record is created or updated to `status: "PAID"`.
   - **Stock Movement**: Stock moves directly from `reserved_quantity -= qty` to `allocated_quantity += qty`. `available_quantity` is **NOT** deducted a second time.
   - If the customer granted transactional WhatsApp consent, a `WHATSAPP_CONFIRMATION` job is inserted into `outbox_jobs` within the exact same database transaction.

#### Stage 5: Warehouse Scan-to-Pack Barcode Verification
1. The confirmed order appears in the warehouse fulfillment queue.
2. Packing staff opens `/packing` and scans the packing slip barcode to open the order.
3. Staff scans the physical Code 128 barcode of each item being placed in the parcel.
4. The system validates the scanned barcode against the order lines:
   - **Match**: Screen displays visual confirmation, chime, and increments `packed_quantity`. When `packed_quantity == quantity`, `is_packed` becomes `true`.
   - **Mismatch**: Displays a modal alert, error buzzer, and blocks packing until corrected.
5. When all line items are verified, order status updates to `PACKED`.

#### Stage 6: Courier Dispatch & Physical Stock Exit
1. Staff affixes the marketplace or courier shipping label.
2. Staff manually inputs the Courier Partner Name, AWB / Tracking Number, and Tracking URL into the order record.
3. Clicking **"Mark Dispatched"** executes under an exclusive order row lock:
   - Sets `order_items.dispatched_quantity = order_items.packed_quantity`.
   - Sets `orders.dispatched_at = NOW()`.
   - `allocated_quantity` is decremented by the order item quantities.
   - Total physical stock on premises is reduced accordingly.
   - Order status transitions to **`DISPATCHED`**.
   - An outbox job (`WHATSAPP_DISPATCH`) is queued in `outbox_jobs` to send tracking details to opted-in customers.

#### Stage 7: Expiry & Failure Recovery Handling
* **Payment Failure / User Cancellation**: The 15-minute soft hold is released immediately; `reserved_quantity` decrements and `available_quantity` increments back.
* **Reservation Expiry**: Handled by the background reconciliation worker detailed in Section 5B.

---

### B. In-Store POS Quick-Sale Flow (Immediate Counter-Sale Stock Exit)

Walk-in purchases at retail counters or exhibitions do not undergo shipping or courier dispatch:
1. Cashier scans item barcodes on `/pos`.
2. Within a single atomic transaction:
   - Variant rows are locked under `SELECT ... FOR UPDATE` and checked for `available_quantity >= requested_qty`.
   - Stock transitions immediately from `available_quantity -= qty` to `DISPATCHED_EXIT`, directly decrementing physical stock on premises.
   - Order is created directly with `status = 'DELIVERED'`, `channel = 'POS'`, `dispatched_at = NOW()`.
   - Delivery address fields are populated with `"IN_STORE_PICKUP"`.
   - **Mandatory Quantity Tracking**: Every line item in `order_items` explicitly sets:
     - `packed_quantity = quantity`
     - `dispatched_quantity = quantity`
     - `is_packed = true`
     *(This ensures subsequent returns or exchanges pass Trigger A's cumulative dispatched quantity cap check without rejection)*.
   - Payment record is created in `payments` with `status = 'PAID'` under single tender (`CASH`, `UPI_QR`, or `CARD`). (Multi-tender split payment is deferred to Phase 2).
   - Digital receipt is optionally dispatched to customer WhatsApp if phone number is provided.

---

### C. Payment Expiry & Late Confirmation Recovery Flow
1. **Reservation Expiry**:
   - If 15 minutes elapse without payment, the `RESERVATION_EXPIRY` worker locks the order row (`SELECT ... FOR UPDATE WHERE id = :id AND status = 'PENDING' AND reserved_until < NOW()`).
   - The worker executes an atomic update: `available += qty, reserved -= qty, order.status = EXPIRED`.
2. **Late Payment Arrival (Webhook or Reconciliation Detects Payment for Expired Order)**:
   - If payment gateway confirmation arrives after the 15-minute window expired, the system **must not blindly confirm** the order.
   - **Recheck Stock Logic Under Row Lock**:
     ```sql
     SELECT id, available_quantity FROM product_variants WHERE id = :id FOR UPDATE;
     ```
     - **If Available $\ge$ Ordered Qty**: Moves `available -= qty, allocated += qty`, transitions order to `CONFIRMED`, and enqueues `WHATSAPP_CONFIRMATION`.
     - **If Available $<$ Ordered Qty (Sold to another buyer in the interim)**:
       - The system **refuses to force stock negative**.
       - Transitions order to `PAYMENT_RECEIVED_OUT_OF_STOCK`.
       - Flags high-priority alert on the operations dashboard with order reference.
       - Enqueues an administrative task for customer support to issue an immediate 1-click refund or offer alternative variant choice.

---

## 6. Concurrency Control & Race Condition Defense

### 1. Dual-Entity Row Locking (Order & Variant Rows)
* Every state transition locks the `Order` record first:
  ```sql
  SELECT id, status, reserved_until FROM orders WHERE id = :orderId FOR UPDATE;
  ```
* If the order status has already shifted (e.g. from `PENDING` to `CONFIRMED`), a duplicate webhook delivery is a **safe no-op** (returns HTTP 200 OK without re-executing stock transitions).
* If status has shifted to `EXPIRED`, late payment recheck is triggered.
* Marking an order as `DISPATCHED` locks the order row to prevent duplicate dispatch actions.

### 2. Multi-Item Deterministic Variant Locking
To avoid deadlocks, variant IDs are sorted alphabetically before acquiring exclusive locks:
```sql
SELECT id, available_quantity, reserved_quantity 
FROM product_variants 
WHERE id IN (:sortedVariantIds) 
ORDER BY id ASC 
FOR UPDATE;
```

### 3. Database-Level Non-Negative Stock Constraints
```sql
ALTER TABLE product_variants 
ADD CONSTRAINT chk_available_non_negative CHECK (available_quantity >= 0);

ALTER TABLE product_variants 
ADD CONSTRAINT chk_reserved_non_negative CHECK (reserved_quantity >= 0);

ALTER TABLE product_variants 
ADD CONSTRAINT chk_allocated_non_negative CHECK (allocated_quantity >= 0);
```

---

## 7. Webhook Idempotency & Multi-Channel Deduplication

```
┌────────────────────────────────────────────────────────────────────────┐
│                        DEDUPLICATION BOUNDARIES                        │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Orders:          UNIQUE(channel, channel_order_id)                  │
│ 2. Order Lines:     UNIQUE(order_id, external_line_id)                 │
│ 3. Webhook Events:  UNIQUE(provider, event_id)                         │
└────────────────────────────────────────────────────────────────────────┘
```

### 1. Atomic Webhook Processing Rules
Incoming webhooks follow an explicit lifecycle to guarantee idempotency and crash recovery:
1. **Event Ingestion**:
   - Incoming webhook payload arrives.
   - Insert row into `webhook_events` with `provider`, `event_id`, raw payload, and `status = 'PENDING'`.
   - If `(provider, event_id)` already exists:
     - **Status is `COMPLETED`**: Acknowledge immediately with `HTTP 200 OK` (safe no-op).
     - **Status is `FAILED`**: Reject or inspect error message.
     - **Status is `PROCESSING` with `locked_at > NOW() - INTERVAL '5 minutes'`**: In flight, return `HTTP 200 OK`.
     - **Stale `PROCESSING` or `PENDING`**: Claim lock with `UPDATE webhook_events SET status = 'PROCESSING', locked_at = NOW() WHERE id = :id`.
2. **Business Execution**:
   - Within the exact same transaction as the business mutation (order status, payment status, stock update, outbox job):
     - Execute business logic.
     - Execute `UPDATE webhook_events SET status = 'COMPLETED', processed_at = NOW() WHERE id = :id;`.
3. **Mismatched / Fraudulent Webhooks**:
   - If signature is authentic but payload violates business integrity (e.g., amount mismatch or non-INR currency), record `status = 'FAILED'` with `error_message = 'PAYMENT_AMOUNT_MISMATCH'`. Zero orders are confirmed, and zero stock is allocated.

---

## 8. Durable Background Processing & Worker Recovery

All background tasks are persisted in PostgreSQL using the **Transactional Outbox Pattern**:

```sql
CREATE TABLE outbox_jobs (
  id VARCHAR(255) PRIMARY KEY,
  job_type VARCHAR(50) NOT NULL,
  order_id VARCHAR(255),
  payload JSONB NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  retry_count INT NOT NULL DEFAULT 0,
  max_retries INT NOT NULL DEFAULT 3,
  scheduled_for TIMESTAMP NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMP,
  processed_at TIMESTAMP,
  last_error TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Supported Job Types (Aligned with Database Enum)
* `RESERVATION_EXPIRY`
* `PAYMENT_RECONCILIATION`
* `WHATSAPP_CONFIRMATION`
* `WHATSAPP_DISPATCH`
* `WHATSAPP_DELIVERY`
* `WHATSAPP_COMMUNITY_INVITE`

### Unified Atomic Job Claiming, Lease Grant & Stale Recovery
To ensure crash resilience, the worker performs **selection, stale-lease recovery, and lease assignment in a single atomic SQL CTE transaction**:

```sql
WITH claimable AS (
  SELECT id, status
  FROM outbox_jobs
  WHERE (
    (status = 'PENDING' AND (locked_until IS NULL OR locked_until < NOW()))
    OR
    (status = 'PROCESSING' AND locked_until < NOW())  -- Stale expired lease recovery
  )
  AND scheduled_for <= NOW()
  AND retry_count < max_retries
  ORDER BY scheduled_for ASC
  LIMIT 10
  FOR UPDATE SKIP LOCKED
)
UPDATE outbox_jobs j
SET status = 'PROCESSING',
    locked_until = NOW() + INTERVAL '5 minutes',
    retry_count = CASE WHEN claimable.status = 'PROCESSING' THEN j.retry_count + 1 ELSE j.retry_count END
FROM claimable
WHERE j.id = claimable.id
RETURNING j.id, j.job_type, j.payload, j.retry_count;
```

#### Processing Rules:
1. **New Job Claim**: A `PENDING` job transitions to `PROCESSING` with a 5-minute lease. `retry_count` remains 0.
2. **Crash & Stale Recovery**: If a worker process crashes, terminates, or hangs while executing, the job remains in `PROCESSING` until `locked_until < NOW()`. The next worker polling cycle automatically reclaims the expired row via the CTE, increments `retry_count`, and grants a fresh lease.
3. **Max Retries Exceeded**: When `retry_count >= max_retries`, a background reconciliation sweep updates the job to `status = 'FAILED'`, recording the error for administrative inspection.
4. **Successful Completion**:
   ```sql
   UPDATE outbox_jobs 
   SET status = 'COMPLETED', processed_at = NOW(), locked_until = NULL 
   WHERE id = :id;
   ```
5. **Consent Revocation Cancellation**:
   If customer consent was revoked prior to execution, update `status = 'CANCELLED'` with `last_error = 'CONSENT_REVOKED'` and dispatch zero messages.
6. **At-Least-Once Delivery**: External HTTP delivery across third-party networks (WhatsApp Cloud API) adheres to at-least-once delivery semantics; exactly-once delivery across external network crashes cannot be guaranteed.

---

## 9. Profit Reporting Eligibility Architecture

To prevent distortion of financial metrics, reporting is strictly grounded in **recorded fulfillment and financial movements**:

1. **Realized Financial Reporting (Fulfillment Grounded)**:
   - Base reporting on **recorded fulfillment events**: an order enters realized financial calculations once physical fulfillment has occurred (`dispatched_at IS NOT NULL` or `cogs_dispatched > 0`).
   - **Crucial Persistence Rule**: When an order subsequently transitions to `RETURN_PENDING`, `RETURNED`, or is cancelled after dispatch, it **remains permanently included in realized financial reporting**. This ensures customer refunds issued, restocked COGS reversals, return courier costs, and damaged inventory write-offs remain fully visible and correctly deducted.
2. **Projected Pipeline Margin**:
   - Orders in `status IN ('CONFIRMED', 'PACKED')` are calculated under **Projected Margin** views to reflect upcoming fulfillment, but are never mixed into finalized revenue.
3. **Zero Impact States**:
   - Orders in `PENDING`, `EXPIRED`, `PAYMENT_RECEIVED_OUT_OF_STOCK`, or cancelled before dispatch contribute zero to gross sales, net revenue, or profit figures.
