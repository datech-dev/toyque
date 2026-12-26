-- Additive, backward-compatible migration for TOYQUE Enterprise Coupon & Promotion Management System
-- Does NOT drop, truncate, or modify any historical orders, customers, or existing coupon data.

-- Extend CouponDiscountType enum safely
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'FREE_SHIPPING';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'BUY_X_GET_Y';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'CATEGORY';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'PRODUCT';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'FIRST_ORDER';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'MIN_CART_VALUE';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'BUNDLE';
ALTER TYPE "CouponDiscountType" ADD VALUE IF NOT EXISTS 'CUSTOMER_SPECIFIC';

DO $$ BEGIN CREATE TYPE "CouponStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'EXPIRED', 'ARCHIVED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "PromotionType" AS ENUM ('COUPON', 'AUTOMATIC', 'TARGETED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "RuleMatchMode" AS ENUM ('ALL', 'ANY'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "CouponRedemptionStatus" AS ENUM ('PENDING_PAYMENT', 'REDEEMED', 'FAILED', 'CANCELLED', 'REFUNDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "CampaignType" AS ENUM ('WELCOME', 'BIRTHDAY', 'REPEAT_PURCHASE', 'WIN_BACK', 'FESTIVAL', 'CART_RECOVERY', 'CUSTOM'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Add new columns to existing coupons table
ALTER TABLE "coupons"
  ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "internal_description" TEXT,
  ADD COLUMN IF NOT EXISTS "promotion_type" "PromotionType" NOT NULL DEFAULT 'COUPON',
  ADD COLUMN IF NOT EXISTS "status" "CouponStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "min_eligible_quantity" INTEGER,
  ADD COLUMN IF NOT EXISTS "max_eligible_quantity" INTEGER,
  ADD COLUMN IF NOT EXISTS "buy_quantity" INTEGER,
  ADD COLUMN IF NOT EXISTS "get_quantity" INTEGER,
  ADD COLUMN IF NOT EXISTS "usage_limit_per_customer" INTEGER,
  ADD COLUMN IF NOT EXISTS "first_order_only" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "new_customers_only" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "existing_customers_only" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "starts_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "is_stackable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "is_exclusive" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "priority" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "rule_match_mode" "RuleMatchMode" NOT NULL DEFAULT 'ALL',
  ADD COLUMN IF NOT EXISTS "targeting_config" JSONB,
  ADD COLUMN IF NOT EXISTS "code_prefix" TEXT,
  ADD COLUMN IF NOT EXISTS "created_by_id" TEXT;

-- Populate friendly name for any pre-existing coupons
UPDATE "coupons" SET "name" = "code" WHERE "name" = '';

CREATE INDEX IF NOT EXISTS "coupons_status_is_active_idx" ON "coupons"("status", "is_active");
CREATE INDEX IF NOT EXISTS "coupons_promotion_type_is_active_idx" ON "coupons"("promotion_type", "is_active");
CREATE INDEX IF NOT EXISTS "coupons_starts_at_expires_at_idx" ON "coupons"("starts_at", "expires_at");

CREATE TABLE IF NOT EXISTS "coupon_conditions" (
  "id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "field" TEXT NOT NULL,
  "operator" TEXT NOT NULL,
  "value_json" JSONB NOT NULL,
  "group_index" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coupon_conditions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "coupon_conditions_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "coupon_conditions_coupon_id_idx" ON "coupon_conditions"("coupon_id");

CREATE TABLE IF NOT EXISTS "coupon_product_rules" (
  "id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "product_id" TEXT NOT NULL,
  "is_excluded" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coupon_product_rules_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "coupon_product_rules_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "coupon_product_rules_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "coupon_product_rules_coupon_id_product_id_key" ON "coupon_product_rules"("coupon_id", "product_id");
CREATE INDEX IF NOT EXISTS "coupon_product_rules_coupon_id_idx" ON "coupon_product_rules"("coupon_id");
CREATE INDEX IF NOT EXISTS "coupon_product_rules_product_id_idx" ON "coupon_product_rules"("product_id");

CREATE TABLE IF NOT EXISTS "coupon_category_rules" (
  "id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "category_id" TEXT NOT NULL,
  "is_excluded" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coupon_category_rules_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "coupon_category_rules_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "coupon_category_rules_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "coupon_category_rules_coupon_id_category_id_key" ON "coupon_category_rules"("coupon_id", "category_id");
CREATE INDEX IF NOT EXISTS "coupon_category_rules_coupon_id_idx" ON "coupon_category_rules"("coupon_id");
CREATE INDEX IF NOT EXISTS "coupon_category_rules_category_id_idx" ON "coupon_category_rules"("category_id");

CREATE TABLE IF NOT EXISTS "coupon_customer_rules" (
  "id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "customer_id" TEXT NOT NULL,
  "is_excluded" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coupon_customer_rules_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "coupon_customer_rules_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "coupon_customer_rules_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "coupon_customer_rules_coupon_id_customer_id_key" ON "coupon_customer_rules"("coupon_id", "customer_id");
CREATE INDEX IF NOT EXISTS "coupon_customer_rules_coupon_id_idx" ON "coupon_customer_rules"("coupon_id");
CREATE INDEX IF NOT EXISTS "coupon_customer_rules_customer_id_idx" ON "coupon_customer_rules"("customer_id");

CREATE TABLE IF NOT EXISTS "coupon_redemptions" (
  "id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "order_id" TEXT NOT NULL,
  "customer_id" TEXT NOT NULL,
  "status" "CouponRedemptionStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "discount_amount" DECIMAL(12,2) NOT NULL,
  "gross_order_value" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "net_order_value" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "is_first_order" BOOLEAN NOT NULL DEFAULT false,
  "idempotency_key" TEXT,
  "failure_reason" TEXT,
  "redeemed_at" TIMESTAMP(3),
  "released_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "coupon_redemptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "coupon_redemptions_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "coupon_redemptions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "coupon_redemptions_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "coupon_redemptions_idempotency_key_key" ON "coupon_redemptions"("idempotency_key");
CREATE UNIQUE INDEX IF NOT EXISTS "coupon_redemptions_coupon_id_order_id_key" ON "coupon_redemptions"("coupon_id", "order_id");
CREATE INDEX IF NOT EXISTS "coupon_redemptions_coupon_id_status_idx" ON "coupon_redemptions"("coupon_id", "status");
CREATE INDEX IF NOT EXISTS "coupon_redemptions_customer_id_coupon_id_idx" ON "coupon_redemptions"("customer_id", "coupon_id");
CREATE INDEX IF NOT EXISTS "coupon_redemptions_order_id_idx" ON "coupon_redemptions"("order_id");

CREATE TABLE IF NOT EXISTS "promotion_campaigns" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "campaign_type" "CampaignType" NOT NULL DEFAULT 'CUSTOM',
  "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
  "trigger_config" JSONB,
  "audience_config" JSONB,
  "starts_at" TIMESTAMP(3),
  "ends_at" TIMESTAMP(3),
  "created_by_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "promotion_campaigns_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "promotion_campaigns_campaign_type_status_idx" ON "promotion_campaigns"("campaign_type", "status");

CREATE TABLE IF NOT EXISTS "promotion_campaign_coupons" (
  "id" TEXT NOT NULL,
  "campaign_id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "promotion_campaign_coupons_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "promotion_campaign_coupons_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "promotion_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "promotion_campaign_coupons_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "promotion_campaign_coupons_campaign_id_coupon_id_key" ON "promotion_campaign_coupons"("campaign_id", "coupon_id");
CREATE INDEX IF NOT EXISTS "promotion_campaign_coupons_campaign_id_idx" ON "promotion_campaign_coupons"("campaign_id");
CREATE INDEX IF NOT EXISTS "promotion_campaign_coupons_coupon_id_idx" ON "promotion_campaign_coupons"("coupon_id");

CREATE TABLE IF NOT EXISTS "customer_coupon_assignments" (
  "id" TEXT NOT NULL,
  "customer_id" TEXT NOT NULL,
  "coupon_id" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'ADMIN',
  "note" TEXT,
  "expires_at" TIMESTAMP(3),
  "used_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_coupon_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "customer_coupon_assignments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "customer_coupon_assignments_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "customer_coupon_assignments_customer_id_coupon_id_key" ON "customer_coupon_assignments"("customer_id", "coupon_id");
CREATE INDEX IF NOT EXISTS "customer_coupon_assignments_customer_id_idx" ON "customer_coupon_assignments"("customer_id");
CREATE INDEX IF NOT EXISTS "customer_coupon_assignments_coupon_id_idx" ON "customer_coupon_assignments"("coupon_id");

CREATE TABLE IF NOT EXISTS "order_discount_details" (
  "id" TEXT NOT NULL,
  "order_id" TEXT NOT NULL,
  "coupon_id" TEXT,
  "coupon_code" TEXT,
  "promotion_name" TEXT NOT NULL,
  "promotion_type" "PromotionType" NOT NULL DEFAULT 'COUPON',
  "discount_type" "CouponDiscountType" NOT NULL,
  "discount_value" DECIMAL(12,2) NOT NULL,
  "discount_amount" DECIMAL(12,2) NOT NULL,
  "snapshot_json" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_discount_details_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "order_discount_details_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "order_discount_details_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "order_discount_details_order_id_idx" ON "order_discount_details"("order_id");
CREATE INDEX IF NOT EXISTS "order_discount_details_coupon_id_idx" ON "order_discount_details"("coupon_id");
