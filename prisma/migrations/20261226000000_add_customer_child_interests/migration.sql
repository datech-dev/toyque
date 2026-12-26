-- Additive migration: Add customer_child_interests join table linking child profiles to existing product_categories
-- Safe for live production database: does not modify or delete any existing customer, child, category, or order records.

CREATE TABLE IF NOT EXISTS "customer_child_interests" (
    "id" TEXT NOT NULL,
    "child_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_child_interests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "customer_child_interests_child_id_category_id_key"
ON "customer_child_interests"("child_id", "category_id");

CREATE INDEX IF NOT EXISTS "customer_child_interests_child_id_idx"
ON "customer_child_interests"("child_id");

CREATE INDEX IF NOT EXISTS "customer_child_interests_category_id_idx"
ON "customer_child_interests"("category_id");

CREATE INDEX IF NOT EXISTS "customer_children_date_of_birth_idx"
ON "customer_children"("date_of_birth");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'customer_child_interests_child_id_fkey'
    ) THEN
        ALTER TABLE "customer_child_interests"
        ADD CONSTRAINT "customer_child_interests_child_id_fkey"
        FOREIGN KEY ("child_id") REFERENCES "customer_children"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'customer_child_interests_category_id_fkey'
    ) THEN
        ALTER TABLE "customer_child_interests"
        ADD CONSTRAINT "customer_child_interests_category_id_fkey"
        FOREIGN KEY ("category_id") REFERENCES "product_categories"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
