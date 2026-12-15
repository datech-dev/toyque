import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";

export const PIM_TEMPLATE_VERSION = "PIM-XLSX-v1.0";

export const REQUIRED_DATA_SHEETS = [
  "Product Master",
  "Category Attributes",
  "Product Variants",
  "Product Media",
  "Pricing & Inventory",
  "Compliance",
  "Shipping",
  "Channel Listings",
] as const;

/**
 * Prevent CSV/Excel formula injection (DDE / =cmd|... / + / - / @)
 */
export function sanitizeExcelCell(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

const SHEET_HEADERS: Record<string, string[]> = {
  "Product Master": [
    "product_code*",
    "parent_sku*",
    "name*",
    "category_code*",
    "subcategory_code",
    "brand",
    "manufacturer",
    "model_number",
    "product_type*",
    "short_description",
    "long_description",
    "highlights",
    "age_group*",
    "gender_suitability",
    "country_of_origin*",
    "launch_date",
    "status*",
    "box_contents",
    "warranty_summary",
    "assembly_requirement",
    "length_cm",
    "width_cm",
    "height_cm",
    "net_weight_g",
    "material",
    "colour",
    "finish",
    "piece_count",
  ],
  "Category Attributes": [
    "parent_sku*",
    "category_code*",
    "attribute_code*",
    "attribute_value*",
    "unit",
  ],
  "Product Variants": [
    "parent_sku*",
    "variant_sku*",
    "variant_name*",
    "color",
    "size_or_style",
    "pack_count",
    "barcode_ean",
    "mrp*",
    "selling_price*",
    "promotional_price",
    "available_quantity*",
    "reorder_threshold",
    "is_active*",
  ],
  "Product Media": [
    "parent_sku*",
    "variant_sku",
    "media_type*",
    "media_url*",
    "alt_text",
    "sort_order*",
    "is_primary",
  ],
  "Pricing & Inventory": [
    "variant_sku*",
    "purchase_cost",
    "packaging_cost",
    "shipping_cost",
    "gst_rate*",
    "hsn_code*",
    "coupon_eligible",
    "warehouse_name",
    "bin_rack_location",
    "supplier_code",
    "supplier_sku",
    "purchase_date",
    "batch_number",
  ],
  Compliance: [
    "parent_sku*",
    "bis_applicable*",
    "bis_licence_ref",
    "verification_status",
    "manufacturer_importer*",
    "age_warning",
    "choking_hazard",
    "small_parts_warning",
    "battery_safety",
    "label_requirements",
    "document_url",
  ],
  Shipping: [
    "parent_sku*",
    "pkg_length_cm*",
    "pkg_width_cm*",
    "pkg_height_cm*",
    "actual_weight_g*",
    "shipping_class*",
    "fragile_flag",
    "dispatch_sla_hours",
    "shipping_eligible",
    "return_eligible",
    "return_window_days",
  ],
  "Channel Listings": [
    "parent_sku*",
    "channel*",
    "external_listing_id",
    "title_override",
    "description_override",
    "price_override",
    "promo_price_override",
    "channel_category",
    "publication_status*",
  ],
};

function styleHeaderRow(sheet: ExcelJS.Worksheet, headers: string[]) {
  const row = sheet.addRow(headers);
  row.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF202321" },
  };
  row.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  row.height = 26;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length },
  };
  headers.forEach((h, i) => {
    const isLongText = /description|highlights|contents|material|alt_text|url|warning/i.test(h);
    sheet.getColumn(i + 1).width = isLongText ? 36 : Math.min(28, Math.max(15, h.length + 4));
  });
}

function styleDataRows(sheet: ExcelJS.Worksheet) {
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    row.alignment = { vertical: "top", horizontal: "left", wrapText: true };
    if (rowNumber % 2 === 0) {
      row.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFAF8F5" },
      };
    }
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = {
        top: { style: "thin", color: { argb: "FFEAE4DC" } },
        bottom: { style: "thin", color: { argb: "FFEAE4DC" } },
        left: { style: "thin", color: { argb: "FFEAE4DC" } },
        right: { style: "thin", color: { argb: "FFEAE4DC" } },
      };
    });
  });
}

function getSampleRows() {
  const masters = [
    ["TQ-P-001", "TQ-SOFT-001", "Cuddly Organic Bunny Plush", "SOFT_TOYS", "", "Toyque", "Toyque Studio", "BN-01", "SIMPLE", "Ultra-soft organic cotton bunny plush", "Safe newborn-friendly bunny plushie.", "100% Organic Cotton|Machine Washable", "0-2 Years", "UNISEX", "India", "2026-01-15", "ACTIVE", "1x Plush Bunny", "6 Months", "NONE", 15, 12, 28, 180, "Organic Cotton", "Cream", "Matte", 1],
    ["TQ-P-002", "TQ-RC-001", "Turbo Drift 2.4GHz RC Stunt Car", "RC_TOYS", "", "Toyque", "Toyque Mobility", "RC-360", "VARIANT_PARENT", "High-speed 360-degree stunt RC car", "2.4GHz interference-free remote control drift car.", "2.4GHz Remote|USB Rechargeable|LED Lights", "6-8 Years", "UNISEX", "India", "2026-02-01", "ACTIVE", "1x RC Car|1x Remote|1x USB Cable", "6 Months", "NONE", 24, 16, 12, 650, "ABS Plastic", "Crimson Red", "Gloss", 3],
    ["TQ-P-003", "TQ-EDU-001", "Montessori Wooden Phonics & Math Tray", "EDUCATIONAL_TOYS", "", "Toyque", "Toyque Craft", "ED-104", "SIMPLE", "Hands-on wooden alphabet & counting board", "Develops early literacy and numeracy skills.", "Non-toxic water-based paint|Rounded edges", "3-5 Years", "UNISEX", "India", "2026-02-10", "ACTIVE", "1x Wooden Tray|26x Letter Tiles|10x Number Tiles", "1 Year", "NONE", 30, 22, 4, 520, "Beechwood", "Natural Wood", "Smooth Matte", 37],
    ["TQ-P-004", "TQ-BLK-001", "Rainbow 60-Pc Beechwood Building Blocks", "BUILDING_BLOCKS", "", "Toyque", "Toyque Craft", "BL-60", "SIMPLE", "60-piece open-ended wooden block set", "Inspires architectural creativity and motor skills.", "60 Geometric Pieces|Cotton Storage Bag", "3-5 Years", "UNISEX", "India", "2026-03-01", "ACTIVE", "60x Wooden Blocks|1x Carry Bag", "1 Year", "NONE", 28, 22, 8, 1100, "Beechwood", "Multicolor", "Satin", 60],
    ["TQ-P-005", "TQ-MUS-001", "8-Note Wooden Xylophone & Mallet Set", "MUSICAL_TOYS", "", "Toyque", "Toyque Sound", "MU-08", "SIMPLE", "Tuned 8-note wooden rainbow xylophone", "Introduces rhythm and pitch awareness.", "True-tuned Metal Keys|2x Child-safe Mallets", "0-2 Years", "UNISEX", "India", "2026-03-15", "ACTIVE", "1x Xylophone|2x Mallets", "6 Months", "NONE", 26, 14, 5, 410, "Wood & Steel", "Rainbow", "Smooth", 3],
  ];

  const attrs = [
    ["TQ-SOFT-001", "SOFT_TOYS", "soft_fabric", "Organic Cotton", ""],
    ["TQ-SOFT-001", "SOFT_TOYS", "soft_filling", "Organic Kapok", ""],
    ["TQ-SOFT-001", "SOFT_TOYS", "soft_washability", "Machine Washable", ""],
    ["TQ-RC-001", "RC_TOYS", "rc_control_type", "2.4GHz Wireless", ""],
    ["TQ-RC-001", "RC_TOYS", "rc_range_m", 35, "m"],
    ["TQ-RC-001", "RC_TOYS", "rc_power_source", "USB Rechargeable Li-ion", ""],
    ["TQ-EDU-001", "EDUCATIONAL_TOYS", "edu_learning_outcomes", "Letter recognition and basic counting", ""],
    ["TQ-EDU-001", "EDUCATIONAL_TOYS", "edu_skills", "Fine Motor Skills, Numeracy & Literacy", ""],
    ["TQ-BLK-001", "BUILDING_BLOCKS", "block_piece_count", 60, "pcs"],
    ["TQ-BLK-001", "BUILDING_BLOCKS", "block_material", "Beechwood", ""],
    ["TQ-MUS-001", "MUSICAL_TOYS", "music_volume_control", false, ""],
    ["TQ-MUS-001", "MUSICAL_TOYS", "music_modes", "Acoustic", ""],
  ];

  const variants = [
    ["TQ-SOFT-001", "TQ-SOFT-001-CRM", "Cream Standard", "Cream", "28cm", 1, "8901234560011", 799, 599, 549, 25, 5, true],
    ["TQ-RC-001", "TQ-RC-001-RED", "Crimson Red", "Red", "1:16", 1, "8901234560028", 1999, 1499, 1299, 18, 5, true],
    ["TQ-RC-001", "TQ-RC-001-BLU", "Cobalt Blue", "Blue", "1:16", 1, "8901234560035", 1999, 1499, 1299, 12, 5, true],
    ["TQ-EDU-001", "TQ-EDU-001-STD", "Natural Wood", "Natural", "Standard", 1, "8901234560042", 999, 749, "", 30, 5, true],
    ["TQ-BLK-001", "TQ-BLK-001-60", "60-Piece Rainbow", "Multicolor", "60 Pcs", 1, "8901234560059", 1499, 1099, 999, 20, 5, true],
    ["TQ-MUS-001", "TQ-MUS-001-8N", "8-Note Rainbow", "Rainbow", "8-Note", 1, "8901234560066", 699, 499, "", 35, 5, true],
  ];

  const media = [
    ["TQ-SOFT-001", "", "MAIN", "/products/catalog/RA-TY-01-cover.webp", "Organic Bunny Plush Front", 0, true],
    ["TQ-RC-001", "TQ-RC-001-RED", "MAIN", "/products/catalog/RA-TY-02-cover.webp", "RC Stunt Car Red", 0, true],
    ["TQ-EDU-001", "", "MAIN", "/products/catalog/RA-TY-03-cover.webp", "Montessori Phonics Tray", 0, true],
    ["TQ-BLK-001", "", "MAIN", "/products/catalog/RA-TY-04-cover.webp", "Rainbow Wooden Blocks", 0, true],
    ["TQ-MUS-001", "", "MAIN", "/products/catalog/RA-TY-05-cover.webp", "Wooden Xylophone", 0, true],
  ];

  const pricingInv = [
    ["TQ-SOFT-001-CRM", 240, 20, 45, 12, "95030090", true, "Chennai Main", "A-01", "SUP-TQ-01", "BN-01", "2026-01-10", "BATCH-2601"],
    ["TQ-RC-001-RED", 620, 35, 70, 18, "95030030", true, "Chennai Main", "B-04", "SUP-TQ-02", "RC-360-R", "2026-01-20", "BATCH-2602"],
    ["TQ-RC-001-BLU", 620, 35, 70, 18, "95030030", true, "Chennai Main", "B-05", "SUP-TQ-02", "RC-360-B", "2026-01-20", "BATCH-2602"],
    ["TQ-EDU-001-STD", 310, 25, 55, 12, "95030090", true, "Chennai Main", "C-02", "SUP-TQ-01", "ED-104", "2026-02-01", "BATCH-2603"],
    ["TQ-BLK-001-60", 450, 30, 80, 12, "95030090", true, "Chennai Main", "C-08", "SUP-TQ-01", "BL-60", "2026-02-15", "BATCH-2604"],
    ["TQ-MUS-001-8N", 190, 20, 45, 12, "95030090", true, "Chennai Main", "D-01", "SUP-TQ-03", "MU-08", "2026-03-01", "BATCH-2605"],
  ];

  const compliance = [
    ["TQ-SOFT-001", true, "CM/L-81001234", "VERIFIED", "Toyque Retail Pvt Ltd, Chennai", "Safe for 0+ months", false, false, "", "BIS Mark + Batch Code", "/docs/bis-soft-001.pdf"],
    ["TQ-RC-001", true, "CM/L-81005678", "PENDING_REVIEW", "Toyque Retail Pvt Ltd, Chennai", "Not for children under 3 years", true, true, "Do not overcharge Li-ion battery", "BIS + Age Warning", ""],
    ["TQ-EDU-001", true, "CM/L-81009911", "VERIFIED", "Toyque Retail Pvt Ltd, Chennai", "Adult supervision recommended under 3y", false, true, "", "BIS Mark", "/docs/bis-edu-001.pdf"],
    ["TQ-BLK-001", true, "CM/L-81002233", "VERIFIED", "Toyque Retail Pvt Ltd, Chennai", "3+ Years", false, false, "", "BIS Mark", "/docs/bis-blk-001.pdf"],
    ["TQ-MUS-001", true, "CM/L-81004455", "VERIFIED", "Toyque Retail Pvt Ltd, Chennai", "Use under adult supervision", false, false, "", "BIS Mark", "/docs/bis-mus-001.pdf"],
  ];

  const shipping = [
    ["TQ-SOFT-001", 20, 15, 12, 220, "STANDARD", false, 24, true, true, 7],
    ["TQ-RC-001", 28, 20, 15, 750, "STANDARD", true, 24, true, true, 7],
    ["TQ-EDU-001", 32, 24, 6, 600, "STANDARD", false, 24, true, true, 7],
    ["TQ-BLK-001", 30, 24, 10, 1200, "HEAVY", false, 24, true, true, 7],
    ["TQ-MUS-001", 28, 16, 7, 480, "STANDARD", false, 24, true, true, 7],
  ];

  const channels = [
    ["TQ-SOFT-001", "WEBSITE_DIRECT", "", "", "", 599, 549, "Soft Toys", "PUBLISHED"],
    ["TQ-RC-001", "WEBSITE_DIRECT", "", "", "", 1499, 1299, "Remote Control", "PUBLISHED"],
    ["TQ-RC-001", "AMAZON_INDIA", "B0TQRC001", "Toyque Turbo Drift 2.4GHz RC Stunt Car", "", 1599, "", "Toys & Games > RC", "READY"],
    ["TQ-EDU-001", "FLIPKART", "FK-EDU-001", "", "", 799, "", "Educational Toys", "DRAFT"],
    ["TQ-BLK-001", "MEESHO", "MSH-BLK-001", "", "", 1099, "", "Wooden Blocks", "READY"],
  ];

  return { masters, attrs, variants, media, pricingInv, compliance, shipping, channels };
}

function buildExportProductWhere(filters?: { categoryId?: string; status?: string }) {
  const statusFilter = filters?.status?.toUpperCase();
  return {
    deletedAt: null,
    ...(!statusFilter ? { isActive: true } : {}),
    ...(filters?.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(statusFilter && statusFilter !== "ALL" ? { status: statusFilter as any } : {}),
  };
}

/**
 * Dynamically generate the 11-sheet Master Excel Workbook from live PIM & category schemas.
 */
export async function generateMasterExcelWorkbook(
  mode: "blank" | "sample" | "export",
  filters?: { categoryId?: string; status?: string }
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TOYQUE Enterprise PIM";
  workbook.created = new Date();

  const [categories, attrDefs] = await Promise.all([
    prisma.productCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.categoryAttributeDefinition.findMany({
      include: { category: { select: { code: true, name: true } } },
      orderBy: [{ categoryId: "asc" }, { displayOrder: "asc" }],
    }),
  ]);

  // 1. Read Me Sheet
  const readMe = workbook.addWorksheet("Read Me");
  readMe.columns = [
    { header: "Topic", key: "topic", width: 28 },
    { header: "Details", key: "details", width: 95 },
  ];
  readMe.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  readMe.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF202321" } };
  readMe.addRows([
    { topic: "Template Version", details: PIM_TEMPLATE_VERSION },
    { topic: "Brand & Channels", details: "TOYQUE (Website, Amazon India, Flipkart, Meesho, Instagram)" },
    { topic: "Mandatory Fields (*)", details: "Any column header ending with * is mandatory. Leave optional cells blank if not applicable." },
    { topic: "Import Modes", details: "CREATE_ONLY (rejects existing SKUs), UPDATE_EXISTING (updates matched SKUs only), UPSERT_SAFE (creates new & updates provided non-blank fields)." },
    { topic: "Units & Formats", details: "Dimensions in cm, weights in grams (g), dates as YYYY-MM-DD, booleans as TRUE/FALSE, multi-values separated by | or comma." },
    { topic: "Do Not Merge Cells", details: "Data-entry sheets must never contain merged cells. Use Dropdown Values sheet for controlled lists." },
    { topic: "Available Category Codes", details: categories.map((c) => `${c.code || c.slug} (${c.name})`).join(" | ") },
    { topic: "Dynamic Attributes Configured", details: `${attrDefs.length} attribute definitions across ${categories.length} categories.` },
  ]);

  // 2–9. Create all data sheets
  const sheets: Record<string, ExcelJS.Worksheet> = {};
  for (const name of REQUIRED_DATA_SHEETS) {
    const ws = workbook.addWorksheet(name);
    styleHeaderRow(ws, SHEET_HEADERS[name]);
    sheets[name] = ws;
  }

  // 10. Dropdown Values Sheet
  const dropdownSheet = workbook.addWorksheet("Dropdown Values");
  const catCodes = categories.filter((c) => !c.parentId).map((c) => c.code || c.slug);
  const subCatCodes = categories.filter((c) => Boolean(c.parentId)).map((c) => c.code || c.slug);
  const attrCodes = Array.from(new Set(attrDefs.map((a) => a.code)));

  const dropdownColumns = [
    { header: "category_codes", values: catCodes.length ? catCodes : ["RC_TOYS", "EDUCATIONAL_TOYS", "SOFT_TOYS"] },
    { header: "subcategory_codes", values: subCatCodes },
    { header: "age_groups", values: ["0-2 Years", "3-5 Years", "6-8 Years", "9+ Years", "All Ages"] },
    { header: "gender_suitability", values: ["UNISEX", "BOYS", "GIRLS", "NEUTRAL"] },
    { header: "product_types", values: ["SIMPLE", "VARIANT_PARENT", "BUNDLE", "KIT"] },
    { header: "statuses", values: ["DRAFT", "PENDING_APPROVAL", "ACTIVE", "INACTIVE", "ARCHIVED"] },
    { header: "media_types", values: ["MAIN", "ADDITIONAL", "FRONT", "BACK", "SIDE", "TOP", "LIFESTYLE", "PACKAGING", "SIZE_COMPARISON", "VIDEO", "MANUAL"] },
    { header: "shipping_classes", values: ["STANDARD", "OVERSIZED", "HEAVY", "EXPRESS_ELIGIBLE"] },
    { header: "channels", values: ["WEBSITE_DIRECT", "AMAZON_INDIA", "FLIPKART", "MEESHO", "INSTAGRAM"] },
    { header: "verification_statuses", values: ["UNVERIFIED", "PENDING_REVIEW", "VERIFIED", "EXPIRED"] },
    { header: "attribute_codes", values: attrCodes },
  ];

  styleHeaderRow(
    dropdownSheet,
    dropdownColumns.map((d) => d.header)
  );
  const maxLen = Math.max(...dropdownColumns.map((d) => d.values.length), 1);
  for (let r = 0; r < maxLen; r++) {
    dropdownSheet.addRow(dropdownColumns.map((d) => d.values[r] ?? ""));
  }

  // 11. Import Errors_Results Sheet
  const errSheet = workbook.addWorksheet("Import Errors_Results");
  styleHeaderRow(errSheet, [
    "sheet_name",
    "row_number",
    "column_name",
    "sku_ref",
    "severity",
    "message",
  ]);

  if (mode === "sample") {
    const sample = getSampleRows();
    sample.masters.forEach((r) => sheets["Product Master"].addRow(r.map(sanitizeExcelCell)));
    sample.attrs.forEach((r) => sheets["Category Attributes"].addRow(r.map(sanitizeExcelCell)));
    sample.variants.forEach((r) => sheets["Product Variants"].addRow(r.map(sanitizeExcelCell)));
    sample.media.forEach((r) => sheets["Product Media"].addRow(r.map(sanitizeExcelCell)));
    sample.pricingInv.forEach((r) => sheets["Pricing & Inventory"].addRow(r.map(sanitizeExcelCell)));
    sample.compliance.forEach((r) => sheets["Compliance"].addRow(r.map(sanitizeExcelCell)));
    sample.shipping.forEach((r) => sheets["Shipping"].addRow(r.map(sanitizeExcelCell)));
    sample.channels.forEach((r) => sheets["Channel Listings"].addRow(r.map(sanitizeExcelCell)));
  } else if (mode === "export") {
    const products = await prisma.product.findMany({
      where: buildExportProductWhere(filters),
      include: {
        category: true,
        subcategory: true,
        variants: true,
        media: { orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
        compliance: true,
        shippingProfile: true,
        channelListings: true,
      },
      orderBy: { createdAt: "desc" },
    });

    for (const p of products) {
      const pSku = p.parentSku || p.variants[0]?.sku || p.slug;
      const catCode = p.category.code || p.category.slug;
      const defaultHsn =
        p.hsnCode ||
        (catCode.includes("toy") ? "95030090" : catCode.includes("hair") || catCode.includes("scrunch") || catCode.includes("bow") ? "96159000" : "71179090");

      sheets["Product Master"].addRow(
        [
          p.productCode || pSku,
          pSku,
          p.name,
          catCode,
          p.subcategory?.code || "",
          p.brand || "Toyque",
          p.manufacturer || "Toyque",
          p.modelNumber || "",
          p.productType,
          p.shortDescription || "",
          p.description || "",
          p.highlights.join("|"),
          p.targetAgeGroup || "All Ages",
          p.genderSuitability,
          p.countryOfOrigin,
          p.launchDate ? p.launchDate.toISOString().slice(0, 10) : "",
          p.status,
          p.boxContents.join("|"),
          p.warrantySummary || "",
          p.assemblyRequirement,
          p.lengthCm ? Number(p.lengthCm) : "",
          p.widthCm ? Number(p.widthCm) : "",
          p.heightCm ? Number(p.heightCm) : "",
          p.netWeightGrams ? Number(p.netWeightGrams) : "",
          p.material || "",
          p.color || "",
          p.finish || "",
          p.pieceCount ?? "",
        ].map(sanitizeExcelCell)
      );

      if (p.dynamicAttributes && typeof p.dynamicAttributes === "object") {
        for (const [attrCode, attrVal] of Object.entries(p.dynamicAttributes as Record<string, unknown>)) {
          sheets["Category Attributes"].addRow(
            [
              pSku,
              catCode,
              attrCode,
              Array.isArray(attrVal) ? attrVal.join(", ") : String(attrVal ?? ""),
              "",
            ].map(sanitizeExcelCell)
          );
        }
      }

      for (const v of p.variants) {
        sheets["Product Variants"].addRow(
          [
            pSku,
            v.sku,
            v.variantName,
            v.color || "",
            v.sizeOrStyle || "",
            v.packCount,
            v.barcode || "",
            v.mrp ? Number(v.mrp) : Number(v.sellingPrice),
            Number(v.sellingPrice),
            v.promotionalPrice ? Number(v.promotionalPrice) : "",
            v.availableQuantity,
            v.reorderThreshold,
            v.isActive,
          ].map(sanitizeExcelCell)
        );

        sheets["Pricing & Inventory"].addRow(
          [
            v.sku,
            Number(v.costPrice),
            Number(v.packagingCost),
            Number(v.shippingCost),
            Number(p.gstRate),
            defaultHsn,
            v.couponEligible,
            v.warehouseName || "Main Warehouse",
            v.binRackLocation || "",
            "",
            "",
            v.purchaseDate ? v.purchaseDate.toISOString().slice(0, 10) : "",
            v.batchNumber || "",
          ].map(sanitizeExcelCell)
        );
      }

      const mediaItems =
        p.media.length > 0
          ? p.media.map((m) => ({
              mediaType: m.mediaType,
              url: m.url,
              altText: m.altText || p.name,
              sortOrder: m.sortOrder,
              isPrimary: m.isPrimary,
            }))
          : p.images.map((img, idx) => ({
              mediaType: idx === 0 ? "MAIN" : "ADDITIONAL",
              url: img.imageUrl,
              altText: img.altText || p.name,
              sortOrder: img.sortOrder,
              isPrimary: img.isPrimary,
            }));

      for (const m of mediaItems) {
        sheets["Product Media"].addRow(
          [pSku, "", m.mediaType, m.url, m.altText, m.sortOrder, m.isPrimary].map(sanitizeExcelCell)
        );
      }

      if (p.compliance) {
        sheets["Compliance"].addRow(
          [
            pSku,
            p.compliance.bisApplicable,
            p.compliance.bisLicenceRef || "",
            p.compliance.verificationStatus,
            p.compliance.manufacturerImporter || "",
            p.compliance.ageWarning || "",
            p.compliance.chokingHazard,
            p.compliance.smallPartsWarning,
            p.compliance.batterySafety || "",
            p.compliance.labelRequirements || "",
            p.compliance.documentUrls[0] || "",
          ].map(sanitizeExcelCell)
        );
      }

      if (p.shippingProfile) {
        sheets["Shipping"].addRow(
          [
            pSku,
            p.shippingProfile.packageLengthCm ? Number(p.shippingProfile.packageLengthCm) : "",
            p.shippingProfile.packageWidthCm ? Number(p.shippingProfile.packageWidthCm) : "",
            p.shippingProfile.packageHeightCm ? Number(p.shippingProfile.packageHeightCm) : "",
            p.shippingProfile.actualWeightGrams ? Number(p.shippingProfile.actualWeightGrams) : "",
            p.shippingProfile.shippingClass,
            p.shippingProfile.isFragile,
            p.shippingProfile.dispatchSlaHours,
            p.shippingProfile.shippingEligible,
            p.shippingProfile.returnEligible,
            p.shippingProfile.returnWindowDays,
          ].map(sanitizeExcelCell)
        );
      }

      for (const cl of p.channelListings) {
        sheets["Channel Listings"].addRow(
          [
            pSku,
            cl.channel,
            cl.externalListingId || "",
            cl.titleOverride || "",
            cl.descriptionOverride || "",
            cl.priceOverride ? Number(cl.priceOverride) : "",
            cl.promoPriceOverride ? Number(cl.promoPriceOverride) : "",
            cl.channelCategory || "",
            cl.publicationStatus,
          ].map(sanitizeExcelCell)
        );
      }
    }
  }

  // Apply Excel Data Validation Dropdowns after adding rows so addRow() starts at row 2
  const maxMasterValidationRow = Math.max(
    200,
    sheets["Product Master"].rowCount + 50,
    sheets["Channel Listings"].rowCount + 50
  );
  for (let r = 2; r <= maxMasterValidationRow; r++) {
    sheets["Product Master"].getCell(`D${r}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: [`'Dropdown Values'!$A$2:$A$${Math.max(2, catCodes.length + 1)}`],
    };
    sheets["Product Master"].getCell(`I${r}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: ["'Dropdown Values'!$E$2:$E$5"],
    };
    sheets["Product Master"].getCell(`M${r}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: ["'Dropdown Values'!$C$2:$C$6"],
    };
    sheets["Product Master"].getCell(`Q${r}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: ["'Dropdown Values'!$F$2:$F$6"],
    };
    sheets["Channel Listings"].getCell(`B${r}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: ["'Dropdown Values'!$I$2:$I$6"],
    };
  }

  for (const name of REQUIRED_DATA_SHEETS) {
    styleDataRows(sheets[name]);
  }
  styleDataRows(readMe);
  styleDataRows(dropdownSheet);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

const SIMPLE_HEADERS = [
  "sku*",
  "parent_sku",
  "product_name*",
  "category*",
  "mrp",
  "selling_price*",
  "cost_price",
  "stock_qty*",
  "age_group",
  "brand",
  "material",
  "color",
  "size_or_style",
  "image_url",
  "short_description",
  "gst_rate",
  "hsn_code",
  "status",
];

/**
 * Generate a clean, easy-to-fill 1-sheet Excel workbook (+ reference Dropdown Values).
 */
export async function generateSimpleExcelWorkbook(
  mode: "blank" | "sample" | "export",
  filters?: { categoryId?: string; status?: string }
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TOYQUE";
  workbook.created = new Date();

  const categories = await prisma.productCategory.findMany({
    orderBy: { sortOrder: "asc" },
  });
  const catCodes = categories.map((c) => c.code || c.slug);

  const sheet = workbook.addWorksheet("Products");
  styleHeaderRow(sheet, SIMPLE_HEADERS);

  const dropdownSheet = workbook.addWorksheet("Dropdown Values");
  styleHeaderRow(dropdownSheet, ["category", "age_group", "status"]);
  const ageGroups = ["0-2 Years", "3-5 Years", "6-8 Years", "9+ Years", "All Ages"];
  const statuses = ["ACTIVE", "DRAFT", "INACTIVE"];
  const maxRows = Math.max(catCodes.length, ageGroups.length, statuses.length, 1);
  for (let i = 0; i < maxRows; i++) {
    dropdownSheet.addRow([catCodes[i] ?? "", ageGroups[i] ?? "", statuses[i] ?? ""]);
  }

  if (mode === "sample") {
    const firstCat = catCodes[0] || "kids-toys";
    const secondCat = catCodes[1] || firstCat;
    const samples = [
      ["TQ-TOY-101", "TQ-TOY-101", "Rainbow Wooden Stacking Ring", firstCat, 699, 499, 220, 25, "0-2 Years", "Toyque", "Natural Beechwood", "Multicolor", "Standard", "/products/catalog/RA-TY-01-cover.webp", "Safe non-toxic wooden stacking rings for toddlers", 12, "95030090", "ACTIVE"],
      ["TQ-TOY-102-RED", "TQ-TOY-102", "Stunt Drift RC Car - Red", firstCat, 1999, 1499, 650, 15, "6-8 Years", "Toyque", "ABS Plastic", "Red", "1:16 Scale", "/products/catalog/RA-TY-02-cover.webp", "2.4GHz USB rechargeable stunt RC car", 18, "95030030", "ACTIVE"],
      ["TQ-TOY-102-BLU", "TQ-TOY-102", "Stunt Drift RC Car - Blue", firstCat, 1999, 1499, 650, 12, "6-8 Years", "Toyque", "ABS Plastic", "Blue", "1:16 Scale", "/products/catalog/RA-TY-02-cover.webp", "2.4GHz USB rechargeable stunt RC car", 18, "95030030", "ACTIVE"],
      ["TQ-ACC-201", "TQ-ACC-201", "Pastel Bow Hair Clip Set (Pack of 4)", secondCat, 199, 149, 45, 40, "3-5 Years", "Toyque", "Satin & Alloy", "Pastel Pink", "Pack of 4", "/products/catalog/RA-BW-01-cover.webp", "Gentle no-slip satin bow clips for kids", 12, "96159000", "ACTIVE"],
    ];
    samples.forEach((row) => sheet.addRow(row.map(sanitizeExcelCell)));
  } else if (mode === "export") {
    const products = await prisma.product.findMany({
      where: buildExportProductWhere(filters),
      include: {
        category: true,
        variants: { orderBy: { createdAt: "asc" } },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        media: { orderBy: { sortOrder: "asc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    });

    for (const p of products) {
      const catCode = p.category.code || p.category.slug;
      const pSku = p.parentSku || p.variants[0]?.sku || p.slug;
      const imgUrl = p.media[0]?.url || p.images[0]?.imageUrl || "";
      const defaultHsn =
        p.hsnCode ||
        (catCode.includes("toy") ? "95030090" : catCode.includes("hair") || catCode.includes("scrunch") || catCode.includes("bow") ? "96159000" : "71179090");

      for (const v of p.variants) {
        sheet.addRow(
          [
            v.sku,
            pSku,
            p.name,
            catCode,
            v.mrp ? Number(v.mrp) : Number(v.sellingPrice),
            Number(v.sellingPrice),
            Number(v.costPrice),
            v.availableQuantity,
            p.targetAgeGroup || "All Ages",
            p.brand || "Toyque",
            p.material || "",
            v.color || p.color || "",
            v.sizeOrStyle || "",
            imgUrl,
            p.shortDescription || p.description || "",
            Number(p.gstRate),
            defaultHsn,
            p.status,
          ].map(sanitizeExcelCell)
        );
      }
    }
  }

  // Apply Excel Data Validation Dropdowns after adding rows so addRow() starts at row 2
  const maxSimpleValidationRow = Math.max(300, sheet.rowCount + 50);
  for (let r = 2; r <= maxSimpleValidationRow; r++) {
    if (catCodes.length > 0) {
      sheet.getCell(`D${r}`).dataValidation = {
        type: "list",
        allowBlank: false,
        formulae: [`'Dropdown Values'!$A$2:$A$${catCodes.length + 1}`],
      };
    }
    sheet.getCell(`I${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["'Dropdown Values'!$B$2:$B$6"],
    };
    sheet.getCell(`R${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["'Dropdown Values'!$C$2:$C$4"],
    };
  }

  styleDataRows(sheet);
  styleDataRows(dropdownSheet);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/**
 * Generate downloadable row-level error report workbook.
 */
export async function generateErrorReportWorkbook(
  errors: Array<{
    sheetName: string;
    rowNumber: number;
    columnName: string;
    skuRef?: string | null;
    severity: string;
    message: string;
  }>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Import Errors_Results");
  styleHeaderRow(sheet, [
    "sheet_name",
    "row_number",
    "column_name",
    "sku_ref",
    "severity",
    "message",
  ]);
  for (const err of errors) {
    sheet.addRow(
      [
        err.sheetName,
        err.rowNumber,
        err.columnName,
        err.skuRef || "",
        err.severity,
        err.message,
      ].map(sanitizeExcelCell)
    );
  }

  styleDataRows(sheet);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
