-- Add Bulk Buyer approval flag on customers
ALTER TABLE "customers"
ADD COLUMN IF NOT EXISTS "is_bulk_buyer" BOOLEAN NOT NULL DEFAULT false;

-- Add dedicated wholesale/bulk price and MOQ fields on product variants
ALTER TABLE "product_variants"
ADD COLUMN IF NOT EXISTS "bulk_price" DECIMAL(12,2),
ADD COLUMN IF NOT EXISTS "bulk_moq" INTEGER NOT NULL DEFAULT 10;

-- Ensure non-negative bulk price and positive MOQ
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_bulk_price_non_negative'
  ) THEN
    ALTER TABLE "product_variants"
    ADD CONSTRAINT "chk_bulk_price_non_negative" CHECK ("bulk_price" IS NULL OR "bulk_price" >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_bulk_moq_positive'
  ) THEN
    ALTER TABLE "product_variants"
    ADD CONSTRAINT "chk_bulk_moq_positive" CHECK ("bulk_moq" > 0);
  END IF;
END $$;
