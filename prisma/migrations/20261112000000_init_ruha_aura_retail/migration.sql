-- Ruha Aura — Initial Production Retail Schema
-- Aligned with docs/DATABASE.md

-- ============================================================
-- 1. ENUMS
-- ============================================================

CREATE TYPE "UserRole" AS ENUM ('OWNER', 'ADMIN', 'STAFF');
CREATE TYPE "ConsentType" AS ENUM ('TRANSACTIONAL_WHATSAPP', 'MARKETING_WHATSAPP');
CREATE TYPE "ConsentAction" AS ENUM ('GRANTED', 'REVOKED');
CREATE TYPE "ConsentSource" AS ENUM ('STOREFRONT_CHECKOUT', 'WHATSAPP_KEYWORD_STOP', 'POS_VERBAL_CONSENT', 'CUSTOMER_PORTAL', 'ADMIN_OVERRIDE');
CREATE TYPE "OrderChannel" AS ENUM ('WEBSITE_DIRECT', 'AMAZON_INDIA', 'MEESHO', 'WHATSAPP_CONCIERGE', 'INSTAGRAM_MANUAL', 'POS_STORE');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING_PAYMENT', 'CONFIRMED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'RETURN_PENDING', 'RETURNED', 'CANCELLED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FAILED', 'UNPAID_COD');
CREATE TYPE "ReturnReason" AS ENUM ('DEFECTIVE_PRODUCT', 'WRONG_ITEM_SENT', 'TRANSIT_DAMAGE', 'CUSTOMER_DISLIKE', 'RTO_UNDELIVERED');
CREATE TYPE "ReturnStatus" AS ENUM ('REQUESTED', 'RECEIVED', 'INSPECTED', 'CLOSED', 'REJECTED');
CREATE TYPE "ReturnInspectionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "InventoryState" AS ENUM ('NONE', 'AVAILABLE', 'RESERVED', 'ALLOCATED', 'RETURN_PENDING', 'DAMAGED_QUARANTINE');
CREATE TYPE "InventoryDestinationState" AS ENUM ('NONE', 'AVAILABLE', 'RESERVED', 'ALLOCATED', 'RETURN_PENDING', 'DAMAGED_QUARANTINE', 'DISPATCHED_EXIT');
CREATE TYPE "PaymentRecordStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED');
CREATE TYPE "PaymentAttemptStatus" AS ENUM ('INITIATED', 'SUCCESS', 'FAILED');
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
CREATE TYPE "WhatsappLogStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED');
CREATE TYPE "OutboxJobType" AS ENUM ('RESERVATION_EXPIRY', 'PAYMENT_RECONCILIATION', 'WHATSAPP_CONFIRMATION', 'WHATSAPP_DISPATCH', 'WHATSAPP_DELIVERY', 'WHATSAPP_COMMUNITY_INVITE');
CREATE TYPE "OutboxJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');
CREATE TYPE "WebhookEventStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- ============================================================
-- 2. TABLES
-- ============================================================

CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "hashed_password" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STAFF',
    "token_version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "whatsapp_number" TEXT,
    "transactional_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "marketing_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "vip_community_joined" BOOLEAN NOT NULL DEFAULT false,
    "total_orders" INTEGER NOT NULL DEFAULT 0,
    "lifetime_value" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "customer_addresses" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "customer_consent_history" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "consent_type" "ConsentType" NOT NULL,
    "action" "ConsentAction" NOT NULL,
    "source" "ConsentSource" NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_consent_history_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "material" TEXT,
    "dimensions" TEXT,
    "target_age_group" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_variants" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "variant_name" TEXT NOT NULL,
    "color" TEXT,
    "size_or_style" TEXT,
    "pack_count" INTEGER NOT NULL DEFAULT 1,
    "attributes" JSONB,
    "cost_price" DECIMAL(12,2) NOT NULL,
    "selling_price" DECIMAL(12,2) NOT NULL,
    "mrp" DECIMAL(12,2),
    "barcode" TEXT,
    "available_quantity" INTEGER NOT NULL DEFAULT 0,
    "reserved_quantity" INTEGER NOT NULL DEFAULT 0,
    "allocated_quantity" INTEGER NOT NULL DEFAULT 0,
    "return_pending_quantity" INTEGER NOT NULL DEFAULT 0,
    "damaged_quarantine_quantity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_images" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "variant_id" TEXT,
    "image_url" TEXT NOT NULL,
    "alt_text" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_images_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "order_number" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "channel" "OrderChannel" NOT NULL,
    "channel_order_id" TEXT,
    "amount_due" DECIMAL(12,2) NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "subtotal_amount" DECIMAL(12,2) NOT NULL,
    "discount_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "shipping_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cogs_dispatched" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "shipping_name" TEXT NOT NULL,
    "shipping_phone" TEXT NOT NULL,
    "shipping_address_line1" TEXT NOT NULL,
    "shipping_address_line2" TEXT,
    "shipping_city" TEXT NOT NULL,
    "shipping_state" TEXT NOT NULL,
    "shipping_pincode" TEXT NOT NULL,
    "courier_name" TEXT,
    "tracking_number" TEXT,
    "invoiceUrl" TEXT,
    "shippingLabelUrl" TEXT,
    "dispatched_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_items" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "external_line_id" TEXT,
    "quantity" INTEGER NOT NULL,
    "packed_quantity" INTEGER NOT NULL DEFAULT 0,
    "dispatched_quantity" INTEGER NOT NULL DEFAULT 0,
    "is_packed" BOOLEAN NOT NULL DEFAULT false,
    "cost_price_snapshot" DECIMAL(12,2) NOT NULL,
    "selling_price_snapshot" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "returns" (
    "id" TEXT NOT NULL,
    "return_number" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "reason" "ReturnReason" NOT NULL,
    "status" "ReturnStatus" NOT NULL DEFAULT 'REQUESTED',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "returns_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "return_items" (
    "id" TEXT NOT NULL,
    "return_id" TEXT NOT NULL,
    "order_item_id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "received_quantity" INTEGER NOT NULL,
    "sellable_quantity" INTEGER NOT NULL DEFAULT 0,
    "damaged_quantity" INTEGER NOT NULL DEFAULT 0,
    "inspection_status" "ReturnInspectionStatus" NOT NULL DEFAULT 'PENDING',
    "inspected_by_id" TEXT,
    "inspected_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "return_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "inventory_transactions" (
    "id" TEXT NOT NULL,
    "operation_reference" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "source_state" "InventoryState" NOT NULL,
    "destination_state" "InventoryDestinationState" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "performed_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "payment_number" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_transaction_id" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "PaymentRecordStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_attempts" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "gateway_order_id" TEXT,
    "gateway_response_code" TEXT,
    "error_message" TEXT,
    "status" "PaymentAttemptStatus" NOT NULL DEFAULT 'INITIATED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_attempts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_refunds" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "refund_number" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "provider_refund_id" TEXT,
    "reason" TEXT NOT NULL,
    "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
    "processed_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_refunds_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "whatsapp_message_logs" (
    "id" TEXT NOT NULL,
    "recipient_phone" TEXT NOT NULL,
    "template_name" TEXT NOT NULL,
    "order_id" TEXT,
    "external_message_id" TEXT,
    "status" "WhatsappLogStatus" NOT NULL DEFAULT 'PENDING',
    "error_code" TEXT,
    "error_message" TEXT,
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "whatsapp_message_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "outbox_jobs" (
    "id" TEXT NOT NULL,
    "job_type" "OutboxJobType" NOT NULL,
    "order_id" TEXT,
    "payload" JSONB NOT NULL,
    "status" "OutboxJobStatus" NOT NULL DEFAULT 'PENDING',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "max_retries" INTEGER NOT NULL DEFAULT 3,
    "scheduled_for" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_until" TIMESTAMP(3),
    "processed_at" TIMESTAMP(3),
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outbox_jobs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "webhook_events" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "WebhookEventStatus" NOT NULL DEFAULT 'PENDING',
    "locked_at" TIMESTAMP(3),
    "processed_at" TIMESTAMP(3),
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "business_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'general',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_settings_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- 3. INDEXES & UNIQUE IDENTIFIERS
-- ============================================================

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_email_idx" ON "users"("email");

CREATE UNIQUE INDEX "customers_phone_key" ON "customers"("phone");
CREATE INDEX "customers_phone_idx" ON "customers"("phone");

CREATE INDEX "customer_addresses_customer_id_idx" ON "customer_addresses"("customer_id");
CREATE INDEX "customer_consent_history_customer_id_idx" ON "customer_consent_history"("customer_id");

CREATE UNIQUE INDEX "product_categories_slug_key" ON "product_categories"("slug");
CREATE INDEX "product_categories_slug_idx" ON "product_categories"("slug");

CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");
CREATE INDEX "products_category_id_idx" ON "products"("category_id");
CREATE INDEX "products_slug_idx" ON "products"("slug");

CREATE UNIQUE INDEX "product_variants_sku_key" ON "product_variants"("sku");
CREATE UNIQUE INDEX "product_variants_barcode_key" ON "product_variants"("barcode");
CREATE INDEX "product_variants_product_id_idx" ON "product_variants"("product_id");
CREATE INDEX "product_variants_sku_idx" ON "product_variants"("sku");
CREATE INDEX "product_variants_barcode_idx" ON "product_variants"("barcode");

CREATE INDEX "product_images_product_id_idx" ON "product_images"("product_id");

CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");
CREATE UNIQUE INDEX "orders_channel_channel_order_id_key" ON "orders"("channel", "channel_order_id");
CREATE INDEX "orders_order_number_idx" ON "orders"("order_number");
CREATE INDEX "orders_customer_id_idx" ON "orders"("customer_id");
CREATE INDEX "orders_status_idx" ON "orders"("status");
CREATE INDEX "orders_channel_idx" ON "orders"("channel");
CREATE INDEX "orders_dispatched_at_idx" ON "orders"("dispatched_at");

CREATE UNIQUE INDEX "order_items_order_id_external_line_id_key" ON "order_items"("order_id", "external_line_id");
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");
CREATE INDEX "order_items_variant_id_idx" ON "order_items"("variant_id");

CREATE UNIQUE INDEX "returns_return_number_key" ON "returns"("return_number");
CREATE INDEX "returns_order_id_idx" ON "returns"("order_id");
CREATE INDEX "returns_return_number_idx" ON "returns"("return_number");

CREATE INDEX "return_items_return_id_idx" ON "return_items"("return_id");
CREATE INDEX "return_items_order_item_id_idx" ON "return_items"("order_item_id");
CREATE INDEX "return_items_variant_id_idx" ON "return_items"("variant_id");

CREATE UNIQUE INDEX "inventory_transactions_unique_state_transition" ON "inventory_transactions"("operation_reference", "variant_id", "source_state", "destination_state");
CREATE INDEX "inventory_transactions_variant_id_idx" ON "inventory_transactions"("variant_id");
CREATE INDEX "inventory_transactions_operation_reference_idx" ON "inventory_transactions"("operation_reference");

CREATE UNIQUE INDEX "payments_payment_number_key" ON "payments"("payment_number");
CREATE UNIQUE INDEX "payments_provider_provider_transaction_id_key" ON "payments"("provider", "provider_transaction_id");
CREATE INDEX "payments_order_id_idx" ON "payments"("order_id");
CREATE INDEX "payments_payment_number_idx" ON "payments"("payment_number");

CREATE INDEX "payment_attempts_payment_id_idx" ON "payment_attempts"("payment_id");

CREATE UNIQUE INDEX "payment_refunds_refund_number_key" ON "payment_refunds"("refund_number");
CREATE UNIQUE INDEX "payment_refunds_provider_refund_id_key" ON "payment_refunds"("provider_refund_id");
CREATE INDEX "payment_refunds_payment_id_idx" ON "payment_refunds"("payment_id");
CREATE INDEX "payment_refunds_provider_refund_id_idx" ON "payment_refunds"("provider_refund_id");

CREATE INDEX "whatsapp_message_logs_recipient_phone_idx" ON "whatsapp_message_logs"("recipient_phone");
CREATE INDEX "whatsapp_message_logs_external_message_id_idx" ON "whatsapp_message_logs"("external_message_id");

CREATE INDEX "outbox_jobs_status_scheduled_for_idx" ON "outbox_jobs"("status", "scheduled_for");
CREATE INDEX "outbox_jobs_locked_until_idx" ON "outbox_jobs"("locked_until");

CREATE UNIQUE INDEX "webhook_events_provider_event_id_key" ON "webhook_events"("provider", "event_id");
CREATE INDEX "webhook_events_status_idx" ON "webhook_events"("status");

CREATE UNIQUE INDEX "business_settings_key_key" ON "business_settings"("key");
CREATE INDEX "business_settings_key_idx" ON "business_settings"("key");

-- ============================================================
-- 4. FOREIGN KEY CONSTRAINTS
-- ============================================================

ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "customer_consent_history" ADD CONSTRAINT "customer_consent_history_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "returns" ADD CONSTRAINT "returns_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_return_id_fkey" FOREIGN KEY ("return_id") REFERENCES "returns"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_inspected_by_id_fkey" FOREIGN KEY ("inspected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_performed_by_id_fkey" FOREIGN KEY ("performed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_processed_by_id_fkey" FOREIGN KEY ("processed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "whatsapp_message_logs" ADD CONSTRAINT "whatsapp_message_logs_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "outbox_jobs" ADD CONSTRAINT "outbox_jobs_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================
-- 5. RELATIONAL CHECK CONSTRAINTS
-- ============================================================

-- Variant Non-Negative Physical Stock Checks
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_available_non_negative" CHECK ("available_quantity" >= 0);
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_reserved_non_negative" CHECK ("reserved_quantity" >= 0);
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_allocated_non_negative" CHECK ("allocated_quantity" >= 0);
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_return_pending_non_negative" CHECK ("return_pending_quantity" >= 0);
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_damaged_quarantine_non_negative" CHECK ("damaged_quarantine_quantity" >= 0);

-- Non-Negative Monetary Values & Positive Payments
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_prices_positive" CHECK ("cost_price" >= 0 AND "selling_price" >= 0);
ALTER TABLE "payments" ADD CONSTRAINT "chk_payment_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "payment_refunds" ADD CONSTRAINT "chk_refund_amount_positive" CHECK ("amount" > 0);

-- Quantity Integrity Checks
ALTER TABLE "order_items" ADD CONSTRAINT "chk_order_item_qty_positive" CHECK ("quantity" > 0);
ALTER TABLE "order_items" ADD CONSTRAINT "chk_packed_qty_valid" CHECK ("packed_quantity" >= 0 AND "packed_quantity" <= "quantity");
ALTER TABLE "order_items" ADD CONSTRAINT "chk_dispatched_qty_valid" CHECK ("dispatched_quantity" >= 0 AND "dispatched_quantity" <= "packed_quantity");
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "chk_inventory_tx_qty_positive" CHECK ("quantity" > 0);

-- Return Inspection Integrity
ALTER TABLE "return_items" ADD CONSTRAINT "chk_return_received_qty_positive" CHECK ("received_quantity" > 0);
ALTER TABLE "return_items" ADD CONSTRAINT "chk_return_subquantities_non_negative" CHECK ("sellable_quantity" >= 0 AND "damaged_quantity" >= 0);
ALTER TABLE "return_items" ADD CONSTRAINT "chk_return_quantities_sum_valid" CHECK ("sellable_quantity" + "damaged_quantity" <= "received_quantity");
ALTER TABLE "return_items" ADD CONSTRAINT "chk_return_inspection_complete" CHECK ("inspection_status" = 'PENDING' OR ("sellable_quantity" + "damaged_quantity" = "received_quantity"));

-- ============================================================
-- 6. CONCURRENCY-SAFE TRIGGERS
-- ============================================================

-- Trigger A: Cumulative Returns Cap with Dispatched Quantity & Parent Row Locking
CREATE OR REPLACE FUNCTION check_cumulative_return_qty()
RETURNS TRIGGER AS $$
DECLARE
  v_dispatched_qty INT;
  v_total_returned_qty INT;
BEGIN
  -- Lock parent order item row to prevent race conditions on concurrent returns
  SELECT "dispatched_quantity" INTO v_dispatched_qty 
  FROM "order_items" 
  WHERE "id" = NEW."order_item_id" 
  FOR UPDATE;

  IF v_dispatched_qty IS NULL THEN
    RAISE EXCEPTION 'Parent order item % does not exist', NEW."order_item_id";
  END IF;

  -- Calculate existing cumulative returns excluding this record
  SELECT COALESCE(SUM("received_quantity"), 0) + NEW."received_quantity" INTO v_total_returned_qty 
  FROM "return_items" 
  WHERE "order_item_id" = NEW."order_item_id" AND "id" != NEW."id";

  -- Enforce cap strictly against actually DISPATCHED quantity
  IF v_total_returned_qty > v_dispatched_qty THEN
    RAISE EXCEPTION 'Cumulative return quantity (%) exceeds actually dispatched quantity (%) for order item %', 
      v_total_returned_qty, v_dispatched_qty, NEW."order_item_id";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_cumulative_returns
BEFORE INSERT OR UPDATE ON "return_items"
FOR EACH ROW EXECUTE FUNCTION check_cumulative_return_qty();


-- Trigger B: Cumulative Refunds Cap with Verified Captured Payment & Status Awareness
CREATE OR REPLACE FUNCTION check_cumulative_refund_amount()
RETURNS TRIGGER AS $$
DECLARE
  v_payment_status "PaymentRecordStatus";
  v_captured_amount NUMERIC(12,2);
  v_active_refunded NUMERIC(12,2);
BEGIN
  -- If this refund is FAILED, it consumes zero refundable capacity
  IF NEW."status" = 'FAILED' THEN
    RETURN NEW;
  END IF;

  -- Lock parent payment row to inspect status and amount under exclusive lock
  SELECT "status", "amount" INTO v_payment_status, v_captured_amount 
  FROM "payments" 
  WHERE "id" = NEW."payment_id" 
  FOR UPDATE;

  IF v_captured_amount IS NULL THEN
    RAISE EXCEPTION 'Parent payment % does not exist', NEW."payment_id";
  END IF;

  -- Require verified captured status before allowing any refund reservation
  IF v_payment_status NOT IN ('PAID', 'PARTIALLY_REFUNDED') THEN
    RAISE EXCEPTION 'Cannot issue refund: parent payment % is not captured (status: %)', 
      NEW."payment_id", v_payment_status;
  END IF;

  -- Sum all active/holding refunds (PENDING and COMPLETED) excluding this record
  SELECT COALESCE(SUM("amount"), 0) INTO v_active_refunded 
  FROM "payment_refunds" 
  WHERE "payment_id" = NEW."payment_id" 
    AND "status" IN ('PENDING', 'COMPLETED') 
    AND "id" != NEW."id";

  -- Enforce cap: active reservations + new refund must not exceed captured amount
  IF (v_active_refunded + NEW."amount") > v_captured_amount THEN
    RAISE EXCEPTION 'Cumulative active refunds (₹%) exceed captured payment amount (₹%) for payment %', 
      (v_active_refunded + NEW."amount"), v_captured_amount, NEW."payment_id";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_cumulative_refunds
BEFORE INSERT OR UPDATE ON "payment_refunds"
FOR EACH ROW EXECUTE FUNCTION check_cumulative_refund_amount();

