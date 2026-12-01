import "dotenv/config";
import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import Papa from "papaparse";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Ruha Aura database...");

  const ownerEmail = process.env.SEED_OWNER_EMAIL;
  const ownerPassword = process.env.SEED_OWNER_PASSWORD;

  if (!ownerEmail || !ownerPassword) {
    throw new Error(
      "FATAL: SEED_OWNER_EMAIL and SEED_OWNER_PASSWORD environment variables are required. " +
      "Seeding aborted to prevent insecure fallback credentials."
    );
  }

  // 1. Clean up existing data in reverse relation order
  await prisma.outboxJob.deleteMany();
  await prisma.whatsappMessageLog.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.returnItem.deleteMany();
  await prisma.return.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.paymentRefund.deleteMany();
  await prisma.paymentAttempt.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customerConsentHistory.deleteMany();
  await prisma.customerAddress.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.businessSetting.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create Owner User
  const hashedPassword = await bcrypt.hash(ownerPassword, 10);
  const owner = await prisma.user.create({
    data: {
      email: ownerEmail,
      name: process.env.SEED_OWNER_NAME || "Ruha Aura Owner",
      hashedPassword,
      role: UserRole.OWNER,
      isActive: true,
      tokenVersion: 1,
    },
  });
  console.log(`✅ Owner account seeded: ${owner.email}`);

  // 3. Seed Default Business Settings
  await prisma.businessSetting.createMany({
    data: [
      { key: "store_name", value: "Ruha Aura", group: "general" },
      { key: "contact_whatsapp", value: "+910000000000", group: "general" },
      { key: "store_address", value: "Store Address Placeholder, City, State - 000000", group: "general" },
      { key: "free_shipping_threshold", value: "499", group: "shipping" },
      { key: "standard_shipping_charge", value: "50", group: "shipping" },
      { key: "currency", value: "INR", group: "general" },
    ],
  });
  console.log("✅ Business settings seeded");

  // 4. Ingest 210 Authentic Ruha Aura Products from CSV
  const csvPath = path.resolve(__dirname, "data/ruha_aura_210_products.csv");
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️ Warning: CSV file not found at ${csvPath}`);
    return;
  }

  const csvContent = fs.readFileSync(csvPath, "utf-8");
  const parsed = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  console.log(`📦 Ingesting ${parsed.data.length} products from CSV...`);

  const categoryMap = new Map<string, string>();

  function slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  let productCount = 0;
  let variantCount = 0;

  for (const row of parsed.data as any[]) {
    if (!row.sku || !row.name) continue;

    const categoryName = (row.category || "Hair accessories").trim();
    const categorySlug = slugify(categoryName);

    let categoryId = categoryMap.get(categorySlug);
    if (!categoryId) {
      const category = await prisma.productCategory.upsert({
        where: { slug: categorySlug },
        update: {},
        create: {
          name: categoryName,
          slug: categorySlug,
          description: `${categoryName} Collection for Ruha Aura`,
          isActive: true,
        },
      });
      categoryId = category.id;
      categoryMap.set(categorySlug, categoryId);
    }

    const productSlug = slugify(`${row.name}-${row.sku}`);
    const price = parseFloat(row.price || "0") || 0;
    const costPrice = parseFloat(row.cost_price || "0") || Math.round(price * 0.4);
    const stock = parseInt(row.stock || "10", 10) || 10;

    // Check cover image existence in public/products/catalog/
    const webpImage = `/products/catalog/${row.sku}-cover.webp`;
    const jpgImage = `/products/catalog/${row.sku}-cover.jpg`;
    let localImageUrl = webpImage;
    const fullWebp = path.resolve(__dirname, `../public${webpImage}`);
    const fullJpg = path.resolve(__dirname, `../public${jpgImage}`);
    if (fs.existsSync(fullJpg) && !fs.existsSync(fullWebp)) {
      localImageUrl = jpgImage;
    }

    const product = await prisma.product.create({
      data: {
        categoryId,
        name: row.name.trim(),
        slug: productSlug,
        description: `${row.name.trim()} - Material: ${row.material || "Standard"}. Dimensions: ${row.dimensions || "Standard"}.`,
        material: row.material || null,
        dimensions: row.dimensions || null,
        targetAgeGroup: row.target_age_group || null,
        isActive: true,
        images: {
          create: {
            imageUrl: localImageUrl,
            altText: row.name.trim(),
            isPrimary: true,
            sortOrder: 0,
          },
        },
      },
    });
    productCount++;

    // Parse options for variants
    const rawOptions = (row.options || "").trim();
    const optionsList = rawOptions
      ? rawOptions.split(";").map((o: string) => o.trim()).filter(Boolean)
      : [];

    if (optionsList.length > 1) {
      let optIdx = 1;
      for (const opt of optionsList) {
        const variantSku = `${row.sku}-${optIdx}`;
        await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: variantSku,
            variantName: opt,
            color: opt,
            sizeOrStyle: row.type || null,
            packCount: 1,
            attributes: { color: opt, collection: row.collection },
            costPrice,
            sellingPrice: price,
            barcode: variantSku,
            availableQuantity: stock,
            isActive: true,
          },
        });
        variantCount++;
        optIdx++;
      }
    } else {
      const optName = optionsList.length === 1 ? optionsList[0] : "Standard";
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: row.sku.trim(),
          variantName: optName,
          color: optName !== "1 Piece" && optName !== "1 Set" ? optName : null,
          sizeOrStyle: row.type || null,
          packCount: optName.includes("Set") ? 2 : 1,
          attributes: { style: optName, collection: row.collection },
          costPrice,
          sellingPrice: price,
          barcode: row.sku.trim(),
          availableQuantity: stock,
          isActive: true,
        },
      });
      variantCount++;
    }
  }

  console.log(`🎉 Seeding complete! Ingested ${productCount} products with ${variantCount} variants.`);
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
