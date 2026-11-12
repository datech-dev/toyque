# Testing Strategy — Ruha Aura

## 1. Testing Goals
* Ensure 100% precision in inventory state transitions (zero overselling across multi-channel orders).
* Guarantee financial calculations (Realized Net Revenue, Effective COGS, and Realized Contribution Profit) based on fulfillment movements, keeping return losses and customer refunds visible without unfulfilled order inflation.
* Verify scan-to-pack barcode matching prevents wrong variant dispatch.
* Confirm that customer WhatsApp opt-in preferences are strictly respected under at-least-once delivery rules.
* Verify that staff and admin accounts are strictly restricted by server-side RBAC authorization.

---

## 2. Test Types & Execution Infrastructure

### A. Unit Testing (`tests/unit/`)
* Runs via `vitest` in an isolated memory environment.
* Tests pure domain math: Realized Net Revenue, Projected Pipeline Margin, Effective COGS reversal, Estimated Contribution Profit, and Zod schemas.

### B. Integration Testing (`tests/integration/`)
* **Real PostgreSQL Concurrency**:
  - Tests run against a dedicated live PostgreSQL test instance using **separate, competing database client connections** and committed test fixtures.
  - **Shared rollback transactions are strictly prohibited** for concurrency tests because they cannot reproduce real PostgreSQL row locking (`SELECT ... FOR UPDATE`), transaction isolation levels, or deadlocks.
* Verifies late-payment recheck, idempotent CSV deduplication, atomic outbox commits, and atomic stale-lease recovery.

### C. Browser End-to-End Testing (`tests/e2e/`)
* **Runner**: **Playwright** (`@playwright/test`).
* Executes full browser automation across desktop and mobile viewports.
* Simulates customer checkout, structured variant selection, laser barcode scanner inputs, single-tender POS checkout, and order tracking.

---

## 3. Test Directory Structure

```
tests/
├── unit/
│   ├── profitability.test.ts          # Realized vs projected profit & COGS math
│   ├── inventory-state.test.ts        # State machine transitions & non-negative checks
│   ├── barcode.test.ts                # Code 128 rendering & SKU formatting
│   └── validations.test.ts            # Zod schemas for checkout & CSV import
├── integration/
│   ├── concurrency-locks.test.ts      # Multi-connection competing row-lock reservations
│   ├── late-payment-recovery.test.ts  # Expiry recovery & out-of-stock handling
│   ├── csv-idempotency.test.ts        # Three-way deduplication checks
│   ├── outbox-worker-crash.test.ts    # Single-transaction CTE stale recovery & lease renewal
│   ├── security-rbac.test.ts          # RBAC denial & session token_version invalidation
│   ├── webhook-signature.test.ts      # Invalid signature rejection & amount mismatch
│   ├── simultaneous-refunds.test.ts   # Parent-locked triggers under parallel load
│   ├── cod-lifecycle.test.ts          # COD UNPAID_COD creation & subsequent collection
│   ├── pos-counter-sale.test.ts       # Packed/dispatched quantities & immediate stock exit
│   ├── returns-after-dispatch.test.ts # Return/refund retention in realized reporting
│   └── marketing-consent.test.ts      # Revoked consent outbox cancellation
├── e2e/
│   ├── storefront-checkout.spec.ts    # Complete browser checkout flow
│   ├── scan-to-pack.spec.ts           # Warehouse barcode scanning & feedback
│   └── order-tracking.spec.ts         # Dual-key tracking lookup & error handling
└── fixtures/
    ├── sample-amazon-orders.csv
    └── sample-meesho-orders.csv
```

---

## 4. Critical Test Scenarios

### A. Concurrency & Race-Condition Tests (Real PostgreSQL Connections)
1. **Parallel Competing Checkouts**:
   - Two distinct database connections simultaneously attempt to reserve the last unit of variant `RA-TOY-001`.
   - Result: Exactly one connection succeeds; the second connection fails with `InsufficientStockError`. Available stock never drops below 0.
2. **Payment Confirmation vs. Expiry Worker Race**:
   - Connection 1 (Expiry worker) and Connection 2 (Payment gateway webhook) target the same `PENDING` order at the 15-minute mark.
   - Result: Exclusive `orders` row lock guarantees sequential execution. If expiry commits first, Connection 2 immediately detects `status = 'EXPIRED'` and branches safely to the Late Payment Stock Recheck.
3. **Simultaneous Refunds / Returns Under Load**:
   - Two staff members submit partial refunds of ₹300 concurrently on an order with a captured payment of ₹500.
   - Result: Row lock on `payments` forces serialization; the first refund succeeds, the second refund is rejected by `trg_check_cumulative_refunds`.
4. **Repeated Dispatch Action**:
   - Two simultaneous requests click "Mark Dispatched" on the same order.
   - Result: The second request detects `status = 'DISPATCHED'` under lock and exits as a no-op; stock is decremented exactly once.
5. **Outbox Worker Atomic Stale-Job Recovery**:
   - Seed a job in `outbox_jobs` with `status = 'PROCESSING'` and `locked_until = NOW() - INTERVAL '1 minute'` (simulating worker crash).
   - Execute the worker's atomic CTE claim query.
   - Result: The expired job is atomically selected and updated in the same query: `status` remains `'PROCESSING'`, `locked_until` is renewed to `NOW() + 5 minutes`, and `retry_count` is incremented by 1.

### B. Security, Webhook & Payment Validation Tests
1. **Explicit RBAC Denial & Route Authorization**:
   - Authenticate client with `STAFF` role credentials.
   - Attempt to access owner-only routes:
     - `GET /api/financials/margins` $\rightarrow$ Expect HTTP 403 Forbidden.
     - `POST /api/orders/:id/refund` $\rightarrow$ Expect HTTP 403 Forbidden.
     - `GET /api/customers/export` $\rightarrow$ Expect HTTP 403 Forbidden.
     - `PUT /api/settings` $\rightarrow$ Expect HTTP 403 Forbidden.
   - Attempt to access admin routes with `STAFF` credentials:
     - `POST /api/catalog/products` $\rightarrow$ Expect HTTP 403 Forbidden.
     - `POST /api/inventory/adjust` $\rightarrow$ Expect HTTP 403 Forbidden.
   - Authenticate with `ADMIN` role credentials:
     - Access to catalog and inventory succeeds (HTTP 200).
     - Access to `/api/financials/margins` and refunds is explicitly rejected (HTTP 403 Forbidden).
   - Authenticate with `OWNER` role credentials:
     - All routes succeed without authorization error.
2. **Session Revocation via `token_version`**:
   - Authenticate staff user, obtain session JWT.
   - Admin sets `users.is_active = false` or increments `token_version`.
   - Result: Subsequent request with previous JWT is immediately rejected with HTTP 401 Unauthorized.
3. **Invalid Webhook Signature Rejection**:
   - Submit webhook payload with invalid HMAC signature or tampered body.
   - Result: HTTP 401/403 rejection; **zero database changes occur** (no order confirmation, no stock movement, no webhook record created).
4. **Authentic Payment with Amount or Currency Mismatch**:
   - Submit webhook with valid cryptographic signature, but payload contains amount ₹100 when order `amount_due` is ₹499 (or currency `USD` instead of `INR`).
   - Result: Webhook event is recorded with `status = 'FAILED'` and `error_message = 'PAYMENT_AMOUNT_MISMATCH'`. Fraud alert is flagged. Order remains in status `PENDING`, and **zero stock is allocated**.
5. **Customer Invoice Expiring Links**:
   - Generate signed invoice download URL. Alter signature or test after expiration timestamp.
   - Result: HTTP 403 Forbidden.

### C. Business Logic, Financial Movements & POS Edge Cases
1. **Financial Reporting Retention on Returns & Dispatched Cancellations**:
   - Create and dispatch an order (`gross_subtotal = 1000`, `cogs_dispatched = 400`, `dispatched_at = NOW()`). Realized revenue = ₹1000.
   - Transition order to `RETURN_PENDING`, inspect item with ₹300 refund and ₹150 restocked sellable COGS (`status = 'RETURNED'`).
   - Result: The order **remains included in realized financial calculations** because fulfillment occurred:
     - Realized Net Revenue = ₹700 (₹1000 - ₹300 refund).
     - Effective COGS = ₹250 (₹400 - ₹150 restocked).
     - Return losses and refunds are fully visible in the financial statement.
   - Pre-dispatch orders (`PENDING`, `EXPIRED`, `CONFIRMED`, `PACKED`, or cancelled before dispatch) contribute zero to realized sales.
2. **In-Store POS Counter Sale (Quantities & Return Capability)**:
   - Cashier completes a single-tender POS transaction (`CASH`).
   - Result: Stock moves directly from `Available` $\rightarrow$ `DISPATCHED_EXIT`. Order status is set directly to `DELIVERED`, and `dispatched_at = NOW()`.
   - **Verification**: `order_items.packed_quantity` and `order_items.dispatched_quantity` both equal `quantity` (`is_packed = true`).
   - Simulate a subsequent return request for the POS order item: Trigger A (`trg_check_cumulative_returns`) verifies `received_quantity <= dispatched_quantity` and **successfully permits the return**.
3. **COD Order Placement & Subsequent Collection**:
   - Placing a COD order bypasses `Reserved`, moving stock directly `Available` $\rightarrow$ `Allocated`.
   - Result: `orders.payment_status = 'UNPAID_COD'`; a record in `payments` is created with `provider: "COD"` and `status: "PENDING"`.
   - Later, simulating delivery cash collection updates `payments.status = 'PAID'` and `orders.payment_status = 'PAID'`.
4. **Delayed Marketing Consent Revocation**:
   - Order delivered with marketing consent active; `outbox_jobs` enqueues VIP community invite scheduled for +24h.
   - Customer replies `STOP` on WhatsApp at +2h (`marketing_opt_in` set to `false`).
   - At +24h, background worker executes task.
   - Result: Worker detects revoked consent, marks job `status = 'CANCELLED'` with reason `'CONSENT_REVOKED'` in `last_error`, and dispatches zero messages.

---

## 5. Quality Check Commands

Each quality check must be run independently:

```bash
# 1. Linting Verification
npm run lint

# 2. Strict TypeScript Type Check
npx tsc --noEmit

# 3. Unit and Integration Test Suite
npm run test

# 4. Playwright End-to-End Browser Tests
npx playwright test

# 5. Next.js Production Build
npm run build
```

---

## 6. Definition of Done (Testing)
- [ ] All unit tests pass with 100% success rate.
- [ ] Multi-item concurrency tests prove zero negative stock under parallel checkout simulation on real PostgreSQL.
- [ ] Financial tests verify Net Revenue, Effective COGS, and Realized Contribution Profit match exact expectations based on recorded fulfillment, retaining full visibility of returns and refunds.
- [ ] Explicit RBAC tests prove `STAFF` and `ADMIN` are denied access to restricted financial, refund, and customer data with HTTP 403.
- [ ] Outbox tests prove single-transaction CTE query reclaims expired `PROCESSING` leases, increments retry count, and handles crash recovery under at-least-once delivery semantics.
- [ ] POS counter-sales verify `packed_quantity = quantity` and `dispatched_quantity = quantity`, allowing subsequent customer returns.
- [ ] Webhook tests prove invalid signatures cause zero state changes, and amount mismatches are logged as failed without confirming orders.
- [ ] End-to-end checkout, scan-to-pack, and order tracking pass on Playwright.
- [ ] Zero TypeScript errors and zero ESLint warnings across the project.
