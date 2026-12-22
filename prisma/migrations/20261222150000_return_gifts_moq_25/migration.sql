-- Update default MOQ for Return Gifts to 25 and enforce minimum on existing rows
ALTER TABLE "bulk_products"
ALTER COLUMN "moq" SET DEFAULT 25;

UPDATE "bulk_products"
SET "moq" = 25
WHERE "moq" < 25;
