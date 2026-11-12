# Database Documentation — Ruha Aura

## 1. Database Engine & Connection
* **Database**: **PostgreSQL 16**
* **ORM**: **Prisma ORM 6.19.3**
* **Connection Pooling**: PgBouncer / Prisma Client connection pool (Default connection limit: 20 per instance).
* **Schema Design Principle**: Finished-goods retail schema. All legacy tailoring, stitching, and measurement models from Aazhi have been completely eliminated.

---

## 2. Naming Conventions
* **Tables**: `snake_case` plural (e.g., `products`, `product_variants`, `orders`, `outbox_jobs`).
* **Columns / Fields**: `snake_case` (mapped in Prisma via `@map("column_name")`).
* **Primary Keys**: `id` using CUID (`cuid()`) strings for collision-free distributed generation.
* **Foreign Keys**: `[singular_table]_id` (e.g., `customer_id`, `product_id`, `order_id`).
* **Timestamps**: `created_at` (`DateTime @default(now())`), `updated_at` (`DateTime @updatedAt`).
* **Currencies**: `Decimal(12, 2)` (strictly prevents floating-point rounding errors).

---

## 3. Entity-Relationship Diagram (Explicit Foreign Keys)

```
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│ product_category │       │     product      │       │ product_variant  │
│                  │◄──────┤                  │◄──────┤ (Structured Attr)│
└──────────────────┘  1:N  └──────────────────┘  1:N  └─────────┬────────┘
                                                                │
                   ┌────────────────────────────────────────────┼────────────────────────────┐
                   │ 1:N                                        │ 1:N                        │ 1:N
                   ▼                                            ▼                            ▼
          ┌──────────────────┐                         ┌──────────────────┐         ┌──────────────────┐
          │    order_item    │                         │   return_item    │         │   inventory_tx   │
          │                  │◄────────────────────────┤                  │         │  (Stock Ledger)  │
          └────────┬─────────┘           1:N           └────────┬─────────┘         └──────────────────┘
                   │                                            │
                   │ N:1                                        │ N:1
                   ▼                                            ▼
          ┌──────────────────┐                         ┌──────────────────┐
          │      order       │◄────────────────────────┤      return      │
          │(Snapshot Address)│           1:N           │  (RTO/Customer)  │
          └────────┬─────────┘                         └──────────────────┘
                   │
                   ├────────────────────────────┬────────────────────────────┐
                   │ 1:N                        │ 1:N                        │ 1:N
                   ▼                            ▼                            ▼
          ┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐
          │     payment      │         │    outbox_job    │         │ whatsapp_msg_log │
          │ (COD / Gateway)  │         │ (Durable Queue)  │         └──────────────────┘
          └────────┬─────────┘         └──────────────────┘
                   │
         ┌─────────┴─────────┐
         │ 1:N               │ 1:N
         ▼                   ▼
┌─────────────────┐ ┌─────────────────┐
│ payment_attempt │ │ payment_refund  │
└─────────────────┘ └─────────────────┘

┌──────────────────┐       ┌──────────────────┐
│     customer     │◄──────┤ customer_address │
│                  │  1:N  └──────────────────┘
└────────┬─────────┘
         │
         ├─────────────────────────────┐
         │ 1:N                         │ 1:N
         ▼                             ▼
┌──────────────────┐          ┌──────────────────┐
│      order       │          │ consent_history  │
└──────────────────┘          └──────────────────┘

┌──────────────────┐          ┌──────────────────┐
│  webhook_event   │          │business_settings │
│  (Independent    │          │ (Configuration)  │
│   Idempotency)   │          └──────────────────┘
└──────────────────┘
```

---

## 4. Tables & Model Definitions

### A. Authentication & Access Control

#### `users`
Internal boutique/warehouse staff and administrators.
* `id`: String (PK, cuid)
* `email`: String (Unique, Indexed)
* `name`: String
* `hashed_password`: String (bcrypt)
* `role`: Enum (`OWNER`, `ADMIN`, `STAFF`)
* `token_version`: Int (Default: 1 — *Incremented on password reset or deactivation*)
* `is_active`: Boolean (Default: true)
* `last_login_at`: DateTime?
* `created_at`, `updated_at`: DateTime

---

### B. Customer CRM, Addresses & Consent Audit

#### `customers`
Customer directory capturing contact info and active messaging preferences.
* `id`: String (PK, cuid)
* `full_name`: String
* `phone`: String (Unique, Indexed, 10-digit format)
* `email`: String?
* `whatsapp_number`: String?
* `transactional_opt_in`: Boolean (Default: false)
* `marketing_opt_in`: Boolean (Default: false)
* `vip_community_joined`: Boolean (Default: false)
* `total_orders`: Int (Default: 0)
* `lifetime_value`: Decimal(12, 2) (Default: 0.00)
* `created_at`, `updated_at`: DateTime

#### `customer_addresses`
Saved address book for customer profiles (CRM lookup only; never referenced by historical orders).
* `id`: String (PK, cuid)
* `customer_id`: String (FK $\rightarrow$ `customers.id`, Cascade Delete)
* `recipient_name`: String
* `phone`: String
* `line1`: String
* `line2`: String?
* `city`: String
* `state`: String
* `pincode`: String (6 digits)
* `is_default`: Boolean (Default: false)

#### `customer_consent_history`
Timestamped immutable audit log of all consent changes.
* `id`: String (PK, cuid)
* `customer_id`: String (FK $\rightarrow$ `customers.id`, Cascade Delete)
* `consent_type`: Enum (`TRANSACTIONAL_WHATSAPP`, `MARKETING_WHATSAPP`)
* `action`: Enum (`GRANTED`, `REVOKED`)
* `source`: Enum (`STOREFRONT_CHECKOUT`, `WHATSAPP_KEYWORD_STOP`, `POS_VERBAL_CONSENT`, `CUSTOMER_PORTAL`, `ADMIN_OVERRIDE`)
* `ip_address`: String?
* `user_agent`: String?
* `created_at`: DateTime (Default: now)

---

### C. Product Catalog & Variant Matrix

#### `product_categories`
Product hierarchy: Children's Toys, Hair Accessories, Jewellery, Combos.
* `id`: String (PK, cuid)
* `name`: String
* `slug`: String (Unique)
* `description`: String?
* `sort_order`: Int (Default: 0)
* `is_active`: Boolean (Default: true)
* `created_at`, `updated_at`: DateTime

#### `products`
Master catalog items grouping variants.
* `id`: String (PK, cuid)
* `name`: String
* `slug`: String (Unique)
* `description`: String? (Text)
* `category_id`: String (FK $\rightarrow$ `product_categories.id`)
* `base_price`: Decimal(12, 2)
* `target_age`: String? (e.g., "0-2y", "3-5y", "6-8y", "9+y")
* `material`: String?
* `is_active`: Boolean (Default: true)
* `is_archived`: Boolean (Default: false)
* `created_at`, `updated_at`: DateTime

#### `product_variants`
The granular unit of retail sales, barcodes, and physical stock with structured selectable attributes.
* `id`: String (PK, cuid)
* `product_id`: String (FK $\rightarrow$ `products.id`, Cascade Delete)
* `variant_name`: String (e.g., "Pastel Pink - Pack of 2")
* **Structured Selectable Attributes (Direct UI Querying)**:
  - `color`: String? (e.g., "Pastel Pink")
  - `size_or_style`: String? (e.g., "Standard", "Small", "Floral")
  - `pack_count`: Int (Default: 1 — e.g., 1, 2, 3)
  - `attributes`: Jsonb? (Key-value map for dynamic variant properties)
* `sku`: String (Unique, Indexed — e.g., `RA-ACC-012-PNK`)
* `barcode`: String (Unique, Indexed — Code 128 payload)
* `cost_price`: Decimal(12, 2)
* `mrp`: Decimal(12, 2)
* `selling_price`: Decimal(12, 2)
* **Physical Stock Accounting Columns**:
  - `available_quantity`: Int (Default: 0) — *Ready for immediate sale*
  - `reserved_quantity`: Int (Default: 0) — *15-minute checkout soft hold*
  - `allocated_quantity`: Int (Default: 0) — *Confirmed order waiting for dispatch*
  - `return_pending_quantity`: Int (Default: 0) — *Returned parcel at warehouse awaiting inspection*
  - `damaged_quarantine_quantity`: Int (Default: 0) — *Damaged/defective goods written off*
* `reorder_threshold`: Int (Default: 5)
* `weight_grams`: Int (Default: 100)
* `is_active`: Boolean (Default: true)
* `created_at`, `updated_at`: DateTime

$$\text{Total Physical Stock on Premises} = \text{available} + \text{reserved} + \text{allocated} + \text{return\_pending} + \text{damaged\_quarantine}$$

#### `product_images`
Image gallery for storefront product display.
* `id`: String (PK, cuid)
* `product_id`: String (FK $\rightarrow$ `products.id`, Cascade Delete)
* `variant_id`: String? (FK $\rightarrow$ `product_variants.id`, Set Null)
* `url`: String
* `alt_text`: String?
* `sort_order`: Int (Default: 0)
* `is_primary`: Boolean (Default: false)
* `created_at`: DateTime

---

### D. Orders & Multi-Channel Sales

#### `orders`
Master sales ledger across all channels.
* `id`: String (PK, cuid)
* `order_number`: String (Unique, Indexed — e.g., `RA-2026-0001`)
* `customer_id`: String? (FK $\rightarrow$ `customers.id`, Set Null)
* `channel`: Enum (`WEBSITE`, `AMAZON`, `MEESHO`, `INSTAGRAM`, `WHATSAPP`, `POS`)
* `channel_order_id`: String? (Indexed — external marketplace order reference)
* `status`: Enum (`PENDING`, `EXPIRED`, `CONFIRMED`, `PACKED`, `DISPATCHED`, `DELIVERED`, `CANCELLED`, `RETURN_PENDING`, `RETURNED`, `PAYMENT_RECEIVED_OUT_OF_STOCK`)
* `payment_status`: Enum (`UNPAID`, `UNPAID_COD`, `PAID`, `REFUNDED`, `PARTIALLY_REFUNDED`)
* `payment_method`: Enum (`ONLINE_GATEWAY`, `COD`, `UPI_QR`, `CASH`, `CARD`)
* `reserved_until`: DateTime? (15-min soft hold for online checkout)
* **Immutable Snapshot of Amount Due at Checkout**:
  - `amount_due`: Decimal(12, 2) — *Canonical snapshot used for gateway amount validation*
* **Delivery Address Snapshot (or In-Store POS Tag)**:
  - `shipping_recipient_name`: String (e.g., customer name or "Walk-in Customer")
  - `shipping_phone`: String
  - `shipping_line1`: String (e.g., address line or "IN_STORE_PICKUP")
  - `shipping_line2`: String?
  - `shipping_city`: String
  - `shipping_state`: String
  - `shipping_pincode`: String
* **Financial & Contribution Profit Attributes**:
  - `gross_subtotal`: Decimal(12, 2)
  - `discount_amount`: Decimal(12, 2)
  - `customer_shipping_fee`: Decimal(12, 2)
  - `customer_refund_amount`: Decimal(12, 2) (Default: 0.00)
  - `net_revenue`: Decimal(12, 2) — *`gross_subtotal - discount_amount + customer_shipping_fee - customer_refund_amount`*
  - `cogs_dispatched`: Decimal(12, 2) (Sum of variant purchase costs at dispatch)
  - `cogs_restocked`: Decimal(12, 2) (Default: 0.00 — *COGS reversed for sellable returned items*)
  - `effective_cogs`: Decimal(12, 2) — *`cogs_dispatched - cogs_restocked`*
  - `marketplace_fee`: Decimal(12, 2) (Default: 0.00)
  - `store_shipping_cost`: Decimal(12, 2) (Actual courier freight incurred)
  - `packaging_cost`: Decimal(12, 2) (Default: 15.00)
  - `non_dispatched_inventory_loss`: Decimal(12, 2) (Default: 0.00)
  - `estimated_contribution_profit`: Decimal(12, 2) — *`net_revenue - (effective_cogs + marketplace_fee + store_shipping_cost + packaging_cost + non_dispatched_inventory_loss)`*
* **Logistics Attributes**:
  - `courier_name`: String?
  - `awb_number`: String? (Indexed)
  - `tracking_url`: String?
  - `dispatched_at`: DateTime?
  - `delivered_at`: DateTime?
* `created_at`, `updated_at`: DateTime
* **Constraint**: `UNIQUE(channel, channel_order_id)`

#### Fulfillment-Grounded Financial Reporting Eligibility:
To ensure return losses, customer refunds, and COGS adjustments remain visible, reporting queries must **never drop orders when their status transitions to `RETURN_PENDING`, `RETURNED`, or post-dispatch cancellation**:
```sql
-- Evaluates Realized Net Revenue and Realized Contribution Profit based on recorded fulfillment movements
SELECT 
  SUM(net_revenue) AS total_realized_revenue,
  SUM(effective_cogs) AS total_effective_cogs,
  SUM(customer_refund_amount) AS total_customer_refunds,
  SUM(estimated_contribution_profit) AS total_realized_contribution_profit
FROM orders
WHERE dispatched_at IS NOT NULL 
   OR status IN ('DISPATCHED', 'DELIVERED', 'RETURN_PENDING', 'RETURNED')
   OR (status = 'CANCELLED' AND dispatched_at IS NOT NULL);
```
* **Projected Order Pipeline View** (Unfulfilled committed orders):
  ```sql
  SELECT SUM(gross_subtotal - discount_amount), SUM(net_revenue - effective_cogs)
  FROM orders
  WHERE status IN ('CONFIRMED', 'PACKED');
  ```
* **Zero Impact States**: Orders in `PENDING`, `EXPIRED`, `PAYMENT_RECEIVED_OUT_OF_STOCK`, or cancelled before dispatch (`dispatched_at IS NULL`) contribute zero to gross sales, net revenue, or profit figures.

#### `order_items`
Individual line items inside an order with unit-level verification.
* `id`: String (PK, cuid)
* `order_id`: String (FK $\rightarrow$ `orders.id`, Cascade Delete)
* `variant_id`: String (FK $\rightarrow$ `product_variants.id`)
* `external_line_id`: String? (Marketplace CSV line identifier)
* `product_name`: String (Historical snapshot)
* `variant_name`: String (Historical snapshot)
* `sku`: String (Historical snapshot)
* `quantity`: Int (Ordered quantity)
* `packed_quantity`: Int (Default: 0 — *Quantity verified during scan-to-pack*)
* `dispatched_quantity`: Int (Default: 0 — *Quantity confirmed handed to courier at dispatch or counter-sale exit*)
* `is_packed`: Boolean (Default: false — *Computed as: `packed_quantity == quantity`*)
* `unit_cost_price`: Decimal(12, 2) (Historical snapshot)
* `unit_selling_price`: Decimal(12, 2) (Historical snapshot)
* `total_price`: Decimal(12, 2) (`quantity * unit_selling_price`)
* `created_at`: DateTime
* **Operational POS Quantity Rule**:
  - For in-store POS counter sales, completed checkout **must explicitly set `packed_quantity = quantity`, `dispatched_quantity = quantity`, and `is_packed = true`** at creation.
  - Setting `dispatched_quantity = quantity` ensures that subsequent customer returns pass Trigger A (`trg_check_cumulative_returns`), which caps returns against actually dispatched units.
* **Constraints**:
  - `UNIQUE(order_id, external_line_id)`
  - `CHECK (quantity > 0)`
  - `CHECK (packed_quantity >= 0 AND packed_quantity <= quantity)`
  - `CHECK (dispatched_quantity >= 0 AND dispatched_quantity <= packed_quantity)`

---

### E. Returns & Reverse Logistics

#### `returns`
Returns tracking customer returns and courier Return-to-Origin (RTO).
* `id`: String (PK, cuid)
* `order_id`: String (FK $\rightarrow$ `orders.id`)
* `return_number`: String (Unique — e.g., `RA-RET-0001`)
* `type`: Enum (`CUSTOMER_RETURN`, `COURIER_RTO`)
* `status`: Enum (`INITIATED`, `RECEIVED_AT_WAREHOUSE`, `INSPECTED`, `CLOSED`)
* `received_at`: DateTime?
* `inspected_at`: DateTime?
* `refund_amount`: Decimal(12, 2) (Default: 0.00)
* `refund_reference`: String?
* `notes`: String? (Text)
* `created_at`, `updated_at`: DateTime
* **Constraint**: `CHECK (refund_amount >= 0)`

#### `return_items`
Inspection and disposition ledger per returned line item.
* `id`: String (PK, cuid)
* `return_id`: String (FK $\rightarrow$ `returns.id`, Cascade Delete)
* `order_item_id`: String (FK $\rightarrow$ `order_items.id`)
* `variant_id`: String (FK $\rightarrow$ `product_variants.id`)
* `received_quantity`: Int
* `sellable_quantity`: Int (Default: 0 — *Restocked into `available_quantity`*)
* `damaged_quantity`: Int (Default: 0 — *Moved into `damaged_quarantine_quantity`*)
* `inspection_status`: Enum (`PENDING`, `PASSED_SELLABLE`, `DAMAGED_DEFECTIVE`, `PARTIALLY_DAMAGED`)
* `inspection_notes`: String?
* `inspected_by_id`: String? (FK $\rightarrow$ `users.id`)
* `created_at`: DateTime
* **Constraints**:
  - `CHECK (received_quantity > 0)`
  - `CHECK (sellable_quantity >= 0 AND damaged_quantity >= 0)`
  - `CHECK (sellable_quantity + damaged_quantity <= received_quantity)`
  - `CHECK (inspection_status = 'PENDING' OR (sellable_quantity + damaged_quantity = received_quantity))`

---

### F. Complete Stock Ledger & Operation Uniqueness

#### `inventory_transactions`
Auditable state-machine ledger for every inventory movement across all stock pools.
* `id`: String (PK, cuid)
* `variant_id`: String (FK $\rightarrow$ `product_variants.id`)
* `order_id`: String? (FK $\rightarrow$ `orders.id`, Set Null)
* `return_id`: String? (FK $\rightarrow$ `returns.id`, Set Null)
* `operation_reference`: String (Operation identifier, e.g., `ORDER:RA-2026-0001`, `RETURN:RA-RET-0001`, `HOLD:cuid`, `ADJUST:cuid`)
* `source_state`: Enum (`NONE`, `AVAILABLE`, `RESERVED`, `ALLOCATED`, `RETURN_PENDING`, `DAMAGED_QUARANTINE`)
* `destination_state`: Enum (`NONE`, `AVAILABLE`, `RESERVED`, `ALLOCATED`, `RETURN_PENDING`, `DAMAGED_QUARANTINE`, `DISPATCHED_EXIT`)
* `quantity`: Int (Positive number of units transitioned)
* `reason`: String
* `performed_by_id`: String? (FK $\rightarrow$ `users.id`, Set Null)
* `created_at`: DateTime (Default: now)
* **Constraints**:
  - `CHECK (quantity > 0)`
  - `UNIQUE(operation_reference, variant_id, source_state, destination_state)`

---

### G. Payments, Attempts, Partial Refunds & COD Records

#### `payments`
Primary payment transaction record for online gateways, in-store POS single tender, and COD.
* `id`: String (PK, cuid)
* `order_id`: String (FK $\rightarrow$ `orders.id`)
* `payment_number`: String (Unique — e.g., `RA-PAY-0001`)
* `provider`: String (e.g., "RAZORPAY", "CASHFREE", "PHONEPE", "COD", "POS_CASH", "DIRECT_UPI")
* `provider_transaction_id`: String? (Provider-scoped reference)
* `amount`: Decimal(12, 2)
* `status`: Enum (`PENDING`, `PAID`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`)
* `created_at`, `updated_at`: DateTime
* **COD Payment Lifecycle**:
  - Upon order placement: `orders.payment_status` is `UNPAID_COD`. A record in `payments` is created with `provider: "COD"`, `status: "PENDING"`, and `amount = orders.amount_due`.
  - Upon cash or UPI delivery collection: `payments.status` is updated to `PAID` with transaction reference, and `orders.payment_status` is updated to `PAID`.
* **In-Store POS Single-Tender**:
  - Created directly with `status: "PAID"` under selected method (`POS_CASH`, `UPI_QR`, or `CARD`). (Multi-tender split payment is deferred to Phase 2).
* **Constraints**:
  - `CHECK (amount > 0)`
  - `UNIQUE(provider, provider_transaction_id)`

#### `payment_attempts`
Audit log of individual gateway interaction attempts per payment session.
* `id`: String (PK, cuid)
* `payment_id`: String (FK $\rightarrow$ `payments.id`, Cascade Delete)
* `attempt_number`: Int
* `gateway_order_id`: String?
* `gateway_response_code`: String?
* `error_message`: String?
* `status`: Enum (`INITIATED`, `SUCCESS`, `FAILED`)
* `created_at`: DateTime (Default: now)

#### `payment_refunds`
Granular ledger supporting multiple partial refunds per payment.
* `id`: String (PK, cuid)
* `payment_id`: String (FK $\rightarrow$ `payments.id`)
* `refund_number`: String (Unique — e.g., `RA-REF-0001`)
* `amount`: Decimal(12, 2)
* `provider_refund_id`: String? (Unique, Indexed)
* `reason`: String
* `status`: Enum (`PENDING`, `COMPLETED`, `FAILED`)
* `processed_by_id`: String? (FK $\rightarrow$ `users.id`)
* `created_at`: DateTime (Default: now)
* **Constraint**: `CHECK (amount > 0)`

---

### H. Operational Records: WhatsApp Logs, Outbox, Webhooks & Settings

#### `whatsapp_message_logs`
Delivery audit trail for all outgoing Meta WhatsApp Cloud API communications.
* `id`: String (PK, cuid)
* `recipient_phone`: String (Indexed)
* `template_name`: String
* `order_id`: String? (FK $\rightarrow$ `orders.id`, Set Null)
* `external_message_id`: String? (Indexed — WAMID returned by Meta)
* `status`: Enum (`PENDING`, `SENT`, `DELIVERED`, `READ`, `FAILED`)
* `error_code`: String?
* `error_message`: String?
* `sent_at`: DateTime?
* `created_at`: DateTime (Default: now)

#### `outbox_jobs`
Transactional outbox table for resilient asynchronous execution with crash recovery and lease tracking.
* `id`: String (PK, cuid)
* `job_type`: Enum (`RESERVATION_EXPIRY`, `PAYMENT_RECONCILIATION`, `WHATSAPP_CONFIRMATION`, `WHATSAPP_DISPATCH`, `WHATSAPP_DELIVERY`, `WHATSAPP_COMMUNITY_INVITE`)
* `order_id`: String? (FK $\rightarrow$ `orders.id`, Set Null)
* `payload`: Jsonb
* `status`: Enum (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`, `CANCELLED`)
* `retry_count`: Int (Default: 0)
* `max_retries`: Int (Default: 3)
* `scheduled_for`: DateTime (Default: now)
* `locked_until`: DateTime? (Lease expiry timestamp)
* `processed_at`: DateTime?
* `last_error`: String? (Error message or cancellation reason such as 'CONSENT_REVOKED')
* `created_at`: DateTime (Default: now)

#### Atomic Stale-Job Recovery & Claiming CTE:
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

#### `webhook_events`
Independent idempotency store for payment and messaging webhooks.
* `id`: String (PK, cuid)
* `provider`: String
* `event_id`: String
* `payload`: Jsonb
* `status`: Enum (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`)
* `locked_at`: DateTime?
* `processed_at`: DateTime?
* `error_message`: String?
* `created_at`: DateTime (Default: now)
* **Constraint**: `UNIQUE(provider, event_id)`

#### `business_settings`
Dynamic runtime configuration table.
* `id`: String (PK, cuid)
* `key`: String (Unique, Indexed — e.g., `store_name`, `free_shipping_threshold`, `contact_whatsapp`)
* `value`: String (Text / JSON payload)
* `group`: String (Default: "general" — e.g., "shipping", "tax", "whatsapp")
* `updated_at`: DateTime @updatedAt

---

## 5. Migration Constraints & Trigger Implementations

### A. SQL Constraints Block
```sql
-- 1. Variant Non-Negative Physical Stock Checks
ALTER TABLE product_variants 
ADD CONSTRAINT chk_available_non_negative CHECK (available_quantity >= 0);

ALTER TABLE product_variants 
ADD CONSTRAINT chk_reserved_non_negative CHECK (reserved_quantity >= 0);

ALTER TABLE product_variants 
ADD CONSTRAINT chk_allocated_non_negative CHECK (allocated_quantity >= 0);

ALTER TABLE product_variants 
ADD CONSTRAINT chk_return_pending_non_negative CHECK (return_pending_quantity >= 0);

ALTER TABLE product_variants 
ADD CONSTRAINT chk_damaged_quarantine_non_negative CHECK (damaged_quarantine_quantity >= 0);

-- 2. Non-Negative Monetary Values & Positive Payments
ALTER TABLE product_variants 
ADD CONSTRAINT chk_prices_positive CHECK (cost_price >= 0 AND selling_price >= 0);

ALTER TABLE payments 
ADD CONSTRAINT chk_payment_amount_positive CHECK (amount > 0);

ALTER TABLE payment_refunds 
ADD CONSTRAINT chk_refund_amount_positive CHECK (amount > 0);

-- 3. Quantity Integrity Checks
ALTER TABLE order_items 
ADD CONSTRAINT chk_order_item_qty_positive CHECK (quantity > 0);

ALTER TABLE order_items 
ADD CONSTRAINT chk_packed_qty_valid CHECK (packed_quantity >= 0 AND packed_quantity <= quantity);

ALTER TABLE order_items 
ADD CONSTRAINT chk_dispatched_qty_valid CHECK (dispatched_quantity >= 0 AND dispatched_quantity <= packed_quantity);

ALTER TABLE inventory_transactions 
ADD CONSTRAINT chk_inventory_tx_qty_positive CHECK (quantity > 0);

-- 4. Return Inspection Integrity
ALTER TABLE return_items 
ADD CONSTRAINT chk_return_received_qty_positive CHECK (received_quantity > 0);

ALTER TABLE return_items 
ADD CONSTRAINT chk_return_subquantities_non_negative CHECK (
  sellable_quantity >= 0 AND damaged_quantity >= 0
);

ALTER TABLE return_items 
ADD CONSTRAINT chk_return_quantities_sum_valid CHECK (
  sellable_quantity + damaged_quantity <= received_quantity
);

ALTER TABLE return_items 
ADD CONSTRAINT chk_return_inspection_complete CHECK (
  inspection_status = 'PENDING' OR (sellable_quantity + damaged_quantity = received_quantity)
);

-- 5. Multi-Channel Deduplication Constraints
ALTER TABLE orders 
ADD CONSTRAINT uq_channel_order_id UNIQUE (channel, channel_order_id);

ALTER TABLE order_items 
ADD CONSTRAINT uq_order_external_line UNIQUE (order_id, external_line_id);

ALTER TABLE payments 
ADD CONSTRAINT uq_provider_tx_id UNIQUE (provider, provider_transaction_id);

ALTER TABLE inventory_transactions 
ADD CONSTRAINT uq_inventory_operation_state UNIQUE (
  operation_reference, 
  variant_id, 
  source_state, 
  destination_state
);

ALTER TABLE webhook_events 
ADD CONSTRAINT uq_provider_event UNIQUE (provider, event_id);
```

### B. Concurrency-Safe Trigger Implementations
```sql
-- Trigger A: Cumulative Returns Cap with Dispatched Quantity & Parent Row Locking
CREATE OR REPLACE FUNCTION check_cumulative_return_qty()
RETURNS TRIGGER AS $$
DECLARE
  v_dispatched_qty INT;
  v_total_returned_qty INT;
BEGIN
  -- Lock parent order item row to prevent race conditions on concurrent returns
  SELECT dispatched_quantity INTO v_dispatched_qty 
  FROM order_items 
  WHERE id = NEW.order_item_id 
  FOR UPDATE;

  IF v_dispatched_qty IS NULL THEN
    RAISE EXCEPTION 'Parent order item % does not exist', NEW.order_item_id;
  END IF;

  -- Calculate existing cumulative returns excluding this record
  SELECT COALESCE(SUM(received_quantity), 0) + NEW.received_quantity INTO v_total_returned_qty 
  FROM return_items 
  WHERE order_item_id = NEW.order_item_id AND id != NEW.id;

  -- Enforce cap strictly against actually DISPATCHED quantity
  IF v_total_returned_qty > v_dispatched_qty THEN
    RAISE EXCEPTION 'Cumulative return quantity (%) exceeds actually dispatched quantity (%) for order item %', 
      v_total_returned_qty, v_dispatched_qty, NEW.order_item_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_cumulative_returns
BEFORE INSERT OR UPDATE ON return_items
FOR EACH ROW EXECUTE FUNCTION check_cumulative_return_qty();


-- Trigger B: Cumulative Refunds Cap with Verified Captured Payment & Status Awareness
CREATE OR REPLACE FUNCTION check_cumulative_refund_amount()
RETURNS TRIGGER AS $$
DECLARE
  v_payment_status TEXT;
  v_captured_amount NUMERIC(12,2);
  v_active_refunded NUMERIC(12,2);
BEGIN
  -- If this refund is FAILED, it consumes zero refundable capacity
  IF NEW.status = 'FAILED' THEN
    RETURN NEW;
  END IF;

  -- Lock parent payment row to inspect status and amount under exclusive lock
  SELECT status, amount INTO v_payment_status, v_captured_amount 
  FROM payments 
  WHERE id = NEW.payment_id 
  FOR UPDATE;

  IF v_captured_amount IS NULL THEN
    RAISE EXCEPTION 'Parent payment % does not exist', NEW.payment_id;
  END IF;

  -- Require verified captured status before allowing any refund reservation
  IF v_payment_status NOT IN ('PAID', 'PARTIALLY_REFUNDED') THEN
    RAISE EXCEPTION 'Cannot issue refund: parent payment % is not captured (status: %)', 
      NEW.payment_id, v_payment_status;
  END IF;

  -- Sum all active/holding refunds (PENDING and COMPLETED) excluding this record
  SELECT COALESCE(SUM(amount), 0) INTO v_active_refunded 
  FROM payment_refunds 
  WHERE payment_id = NEW.payment_id 
    AND status IN ('PENDING', 'COMPLETED') 
    AND id != NEW.id;

  -- Enforce cap: active reservations + new refund must not exceed captured amount
  IF (v_active_refunded + NEW.amount) > v_captured_amount THEN
    RAISE EXCEPTION 'Cumulative active refunds (₹%) exceed captured payment amount (₹%) for payment %', 
      (v_active_refunded + NEW.amount), v_captured_amount, NEW.payment_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_cumulative_refunds
BEFORE INSERT OR UPDATE ON payment_refunds
FOR EACH ROW EXECUTE FUNCTION check_cumulative_refund_amount();
```

---

## 6. Migration Safety & Seeding Protocol

### Safe Migration Protocol
1. **Pre-Migration Backup**:
   - Take a full snapshot prior to executing schema migrations:
     ```bash
     pg_dump -Fc -v -h localhost -U postgres ruha_aura_db > backup_pre_refactor_$(date +%Y%m%d_%H%M%S).dump
     ```
2. **Review Foreign Key Dependencies**:
   - Verify that dropping legacy Aazhi tables (`measurement_*`, `production_*`, `quality_*`) has zero inbound foreign key references.
3. **Execution Commands**:
   - **Local Development**: `npx prisma migrate dev --name refactor_to_ruha_aura_retail`
   - **Production Staging & Deploy**: `npx prisma migrate deploy` *(Strictly prohibit `migrate dev` in production)*.

### Secure Seeding Protocol (`prisma/seed.ts`)
* **Strict Credential Requirement (No Hardcoded Fallbacks)**:
  - The seed script **strictly terminates execution** if owner environment variables are missing:
    ```typescript
    const ownerEmail = process.env.SEED_OWNER_EMAIL;
    const ownerPassword = process.env.SEED_OWNER_PASSWORD;

    if (!ownerEmail || !ownerPassword) {
      throw new Error(
        "FATAL: SEED_OWNER_EMAIL and SEED_OWNER_PASSWORD environment variables are required. " +
        "Seeding aborted to prevent insecure fallback credentials."
      );
    }
    ```
* **Store Settings Placeholders**:
  - `store_name`: `"Ruha Aura"`
  - `contact_whatsapp`: `"+910000000000"` *(Placeholder to be updated via dashboard)*
  - `store_address`: `"Store Address Placeholder, City, State - 000000"` *(Placeholder)*
  - `free_shipping_threshold`: `"499"`
  - `standard_shipping_charge`: `"50"`
