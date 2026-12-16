-- CreateEnum
CREATE TYPE "CustomerGender" AS ENUM ('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "ChildGender" AS ENUM ('BOY', 'GIRL', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('HOME', 'WORK', 'OTHER');

-- AlterTable: customers
ALTER TABLE "customers"
ADD COLUMN "user_id" TEXT,
ADD COLUMN "gender" "CustomerGender",
ADD COLUMN "date_of_birth" TIMESTAMP(3),
ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "email_verified_at" TIMESTAMP(3),
ADD COLUMN "mobile_verified_at" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "customers_user_id_key" ON "customers"("user_id");
CREATE UNIQUE INDEX "customers_email_key" ON "customers"("email");
CREATE INDEX "customers_user_id_idx" ON "customers"("user_id");

-- AddForeignKey
ALTER TABLE "customers"
ADD CONSTRAINT "customers_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: customer_children
CREATE TABLE "customer_children" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "child_name" TEXT,
    "gender" "ChildGender",
    "date_of_birth" TIMESTAMP(3) NOT NULL,
    "parental_consent_given" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_children_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_children_customer_id_idx" ON "customer_children"("customer_id");

-- AddForeignKey
ALTER TABLE "customer_children"
ADD CONSTRAINT "customer_children_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: customer_addresses
ALTER TABLE "customer_addresses"
ADD COLUMN "alternate_mobile_number" TEXT,
ADD COLUMN "house_flat_number" TEXT,
ADD COLUMN "building_name" TEXT,
ADD COLUMN "street" TEXT,
ADD COLUMN "locality" TEXT,
ADD COLUMN "landmark" TEXT,
ADD COLUMN "address_instructions" TEXT,
ADD COLUMN "district" TEXT,
ADD COLUMN "country" TEXT NOT NULL DEFAULT 'India',
ADD COLUMN "latitude" DECIMAL(10,7),
ADD COLUMN "longitude" DECIMAL(10,7),
ADD COLUMN "address_type" "AddressType" NOT NULL DEFAULT 'HOME',
ADD COLUMN "custom_address_label" TEXT;

-- Partial unique index: enforce at most one default address per customer at DB level
CREATE UNIQUE INDEX "customer_addresses_one_default_per_customer"
ON "customer_addresses"("customer_id")
WHERE "is_default" = true;
