-- Create isolated bulk_products table for supplier-sourced wholesale / return gift items
CREATE TABLE IF NOT EXISTS "bulk_products" (
  "id" TEXT NOT NULL,
  "code" TEXT,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'Return Gifts',
  "description" TEXT,
  "image_url" TEXT,
  "target_age_group" TEXT,
  "pack_size" TEXT,
  "moq" INTEGER NOT NULL DEFAULT 10,
  "mrp" DECIMAL(12,2),
  "bulk_price" DECIMAL(12,2) NOT NULL,
  "lead_time_days" INTEGER NOT NULL DEFAULT 5,
  "lead_time_label" TEXT,
  "supplier_name" TEXT,
  "supplier_cost" DECIMAL(12,2),
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bulk_products_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "bulk_products_code_key" ON "bulk_products"("code");
CREATE INDEX IF NOT EXISTS "bulk_products_category_idx" ON "bulk_products"("category");
CREATE INDEX IF NOT EXISTS "bulk_products_is_active_is_available_idx" ON "bulk_products"("is_active", "is_available");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_bulk_products_moq_positive'
  ) THEN
    ALTER TABLE "bulk_products"
    ADD CONSTRAINT "chk_bulk_products_moq_positive" CHECK ("moq" > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_bulk_products_price_non_negative'
  ) THEN
    ALTER TABLE "bulk_products"
    ADD CONSTRAINT "chk_bulk_products_price_non_negative" CHECK ("bulk_price" >= 0);
  END IF;
END $$;

-- Cleanly remove bulk columns from B2C product_variants so warehouse inventory stays isolated
ALTER TABLE "product_variants" DROP CONSTRAINT IF EXISTS "chk_bulk_price_non_negative";
ALTER TABLE "product_variants" DROP CONSTRAINT IF EXISTS "chk_bulk_moq_positive";
ALTER TABLE "product_variants" DROP COLUMN IF EXISTS "bulk_price";
ALTER TABLE "product_variants" DROP COLUMN IF EXISTS "bulk_moq";
