import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import {
  OutboxJobType,
  PimErrorSeverity,
  PimImportMode,
  PimImportStatus,
  PimProductStatus,
  PimProductType,
  Prisma,
} from "@prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import {
  getEffectiveCategoryAttributes,
  validateDynamicAttributes,
} from "./pim-category.service";
import { upsertPimProduct } from "./pim-product.service";
import { PIM_TEMPLATE_VERSION, REQUIRED_DATA_SHEETS } from "./pim-excel.service";

export function isValidXlsxMagicBytes(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  );
}

function sheetToRecords(ws: ExcelJS.Worksheet): Array<{ rowNumber: number; data: Record<string, string> }> {
  const headerRow = ws.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber] = String(cell.value ?? "").trim();
  });

  const rows: Array<{ rowNumber: number; data: Record<string, string> }> = [];
  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const rec: Record<string, string> = {};
    let hasAnyValue = false;
    headers.forEach((header, colIdx) => {
      if (!header) return;
      const raw = row.getCell(colIdx).value;
      const str =
        raw && typeof raw === "object" && "text" in raw
          ? String((raw as any).text ?? "").trim()
          : raw instanceof Date
            ? raw.toISOString().slice(0, 10)
            : String(raw ?? "").trim();
      if (str !== "") hasAnyValue = true;
      rec[header] = str;
    });
    if (hasAnyValue) {
      rows.push({ rowNumber, data: rec });
    }
  });
  return rows;
}

export interface ParsedProductBundle {
  rowNumber: number;
  parentSku: string;
  productCode?: string;
  name: string;
  categoryCode: string;
  subcategoryCode?: string;
  brand?: string;
  manufacturer?: string;
  modelNumber?: string;
  productType: PimProductType;
  shortDescription?: string;
  description?: string;
  highlights: string[];
  targetAgeGroup?: string;
  countryOfOrigin: string;
  status: PimProductStatus;
  boxContents: string[];
  warrantySummary?: string;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  netWeightGrams?: number;
  material?: string;
  color?: string;
  finish?: string;
  pieceCount?: number;
  gstRate: number;
  hsnCode?: string;
  dynamicAttributes: Record<string, unknown>;
  variants: Array<any>;
  media: Array<any>;
  compliance?: any;
  shipping?: any;
  channelListings: Array<any>;
}

/**
 * Validate uploaded .xlsx workbook in dry-run mode and persist preview job + row errors.
 */
export async function validateAndStagePimExcel(params: {
  buffer: Buffer;
  fileName: string;
  uploadedById: string;
}) {
  if (!isValidXlsxMagicBytes(params.buffer)) {
    throw new ValidationError("Invalid file format. Please upload a valid .xlsx Excel workbook.");
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(params.buffer as any);

  const categories = await prisma.productCategory.findMany();
  const catByCode = new Map<string, (typeof categories)[0]>();
  for (const c of categories) {
    if (c.code) catByCode.set(c.code.toUpperCase(), c);
    catByCode.set(c.slug.toUpperCase(), c);
  }

  // Auto-detect Simple 1-Sheet Workbook ("Products" sheet)
  const simpleSheet = workbook.getWorksheet("Products");
  if (simpleSheet && !workbook.getWorksheet("Product Master")) {
    const rows = sheetToRecords(simpleSheet);
    const errors: Array<{
      sheetName: string;
      rowNumber: number;
      columnName: string;
      skuRef?: string;
      severity: PimErrorSeverity;
      message: string;
    }> = [];
    const seenVariantSkus = new Set<string>();
    const grouped = new Map<string, ParsedProductBundle>();

    for (const r of rows) {
      const d = r.data;
      const sku = (d["sku*"] || d["sku"] || "").toUpperCase();
      const parentSku = (d["parent_sku"] || sku).toUpperCase();
      const name = d["product_name*"] || d["product_name"] || "";
      const catCode = (d["category*"] || d["category"] || "").toUpperCase();
      const sellingPrice = Number(d["selling_price*"] ?? d["selling_price"] ?? -1);
      const stockQty = Number(d["stock_qty*"] ?? d["stock_qty"] ?? 0);

      let rowHasError = false;
      if (!sku) {
        errors.push({ sheetName: "Products", rowNumber: r.rowNumber, columnName: "sku*", severity: "ERROR", message: "SKU is required." });
        rowHasError = true;
      } else if (seenVariantSkus.has(sku)) {
        errors.push({ sheetName: "Products", rowNumber: r.rowNumber, columnName: "sku*", skuRef: sku, severity: "ERROR", message: `Duplicate SKU "${sku}" in sheet.` });
        rowHasError = true;
      }
      seenVariantSkus.add(sku);

      if (!name || name.length < 2) {
        errors.push({ sheetName: "Products", rowNumber: r.rowNumber, columnName: "product_name*", skuRef: sku, severity: "ERROR", message: "Product name must be at least 2 characters." });
        rowHasError = true;
      }
      if (!catByCode.get(catCode)) {
        errors.push({ sheetName: "Products", rowNumber: r.rowNumber, columnName: "category*", skuRef: sku, severity: "ERROR", message: `Unknown category "${catCode}".` });
        rowHasError = true;
      }
      if (Number.isNaN(sellingPrice) || sellingPrice < 0) {
        errors.push({ sheetName: "Products", rowNumber: r.rowNumber, columnName: "selling_price*", skuRef: sku, severity: "ERROR", message: "Selling price must be >= 0." });
        rowHasError = true;
      }

      if (rowHasError) continue;

      const variantObj = {
        sku,
        variantName: d["color"] || d["size_or_style"] || "Standard",
        color: d["color"] || null,
        sizeOrStyle: d["size_or_style"] || null,
        packCount: 1,
        barcode: sku,
        mrp: d["mrp"] ? Number(d["mrp"]) : sellingPrice,
        sellingPrice,
        costPrice: d["cost_price"] ? Number(d["cost_price"]) : 0,
        availableQuantity: Number.isNaN(stockQty) ? 0 : stockQty,
        reorderThreshold: 5,
        isActive: (d["status"] || "ACTIVE").toUpperCase() !== "INACTIVE",
      };

      const existingGroup = grouped.get(parentSku);
      if (existingGroup) {
        existingGroup.productType = PimProductType.VARIANT_PARENT;
        existingGroup.variants.push(variantObj);
      } else {
        grouped.set(parentSku, {
          rowNumber: r.rowNumber,
          parentSku,
          productCode: parentSku,
          name,
          categoryCode: catCode,
          brand: d["brand"] || "Toyque",
          productType: PimProductType.SIMPLE,
          shortDescription: d["short_description"] || undefined,
          description: d["short_description"] || undefined,
          highlights: [],
          targetAgeGroup: d["age_group"] || "All Ages",
          countryOfOrigin: "India",
          status: ((d["status"] || "ACTIVE").toUpperCase() as PimProductStatus),
          boxContents: [],
          material: d["material"] || undefined,
          color: d["color"] || undefined,
          gstRate: d["gst_rate"] ? Number(d["gst_rate"]) : 12,
          hsnCode: d["hsn_code"] || "95030090",
          dynamicAttributes: {},
          variants: [variantObj],
          media: d["image_url"]
            ? [{ mediaType: "MAIN", url: d["image_url"], altText: name, sortOrder: 0, isPrimary: true }]
            : [],
          channelListings: [],
        });
      }
    }

    const validProducts = Array.from(grouped.values());
    const errorCount = errors.filter((e) => e.severity === "ERROR").length;

    return prisma.pimImportJob.create({
      data: {
        fileName: params.fileName,
        templateVersion: `${PIM_TEMPLATE_VERSION}-SIMPLE`,
        status: PimImportStatus.PREVIEW_READY,
        totalRows: rows.length,
        validRows: validProducts.length,
        warningRows: 0,
        errorRows: errorCount,
        payloadJson: validProducts as unknown as Prisma.InputJsonValue,
        uploadedById: params.uploadedById,
        errors: {
          create: errors.map((e) => ({
            sheetName: e.sheetName,
            rowNumber: e.rowNumber,
            columnName: e.columnName,
            skuRef: e.skuRef || null,
            severity: e.severity,
            message: e.message,
          })),
        },
      },
      include: { errors: true },
    });
  }

  for (const sheetName of REQUIRED_DATA_SHEETS) {
    if (!workbook.getWorksheet(sheetName)) {
      throw new ValidationError(`Missing required worksheet: "${sheetName}". Please use the Simple or Master Template.`);
    }
  }

  const masterRows = sheetToRecords(workbook.getWorksheet("Product Master")!);
  const attrRows = sheetToRecords(workbook.getWorksheet("Category Attributes")!);
  const variantRows = sheetToRecords(workbook.getWorksheet("Product Variants")!);
  const mediaRows = sheetToRecords(workbook.getWorksheet("Product Media")!);
  const pricingInvRows = sheetToRecords(workbook.getWorksheet("Pricing & Inventory")!);
  const complianceRows = sheetToRecords(workbook.getWorksheet("Compliance")!);
  const shippingRows = sheetToRecords(workbook.getWorksheet("Shipping")!);
  const channelRows = sheetToRecords(workbook.getWorksheet("Channel Listings")!);

  const errors: Array<{
    sheetName: string;
    rowNumber: number;
    columnName: string;
    skuRef?: string;
    severity: PimErrorSeverity;
    message: string;
  }> = [];

  const seenParentSkus = new Set<string>();
  const seenVariantSkus = new Set<string>();
  const validProducts: ParsedProductBundle[] = [];

  // Index auxiliary sheets by parent_sku / variant_sku
  const pricingByVariantSku = new Map<string, Record<string, string>>();
  for (const r of pricingInvRows) {
    const vSku = (r.data["variant_sku*"] || "").toUpperCase();
    if (vSku) pricingByVariantSku.set(vSku, r.data);
  }

  for (const mRow of masterRows) {
    const d = mRow.data;
    const parentSku = (d["parent_sku*"] || "").toUpperCase();
    const name = d["name*"] || "";
    const catCode = (d["category_code*"] || "").toUpperCase();

    let rowHasError = false;
    if (!parentSku) {
      errors.push({
        sheetName: "Product Master",
        rowNumber: mRow.rowNumber,
        columnName: "parent_sku*",
        severity: "ERROR",
        message: "Parent SKU is required.",
      });
      rowHasError = true;
    } else if (seenParentSkus.has(parentSku)) {
      errors.push({
        sheetName: "Product Master",
        rowNumber: mRow.rowNumber,
        columnName: "parent_sku*",
        skuRef: parentSku,
        severity: "ERROR",
        message: `Duplicate parent_sku "${parentSku}" in Product Master.`,
      });
      rowHasError = true;
    }
    seenParentSkus.add(parentSku);

    if (!name || name.length < 2) {
      errors.push({
        sheetName: "Product Master",
        rowNumber: mRow.rowNumber,
        columnName: "name*",
        skuRef: parentSku,
        severity: "ERROR",
        message: "Product name must be at least 2 characters.",
      });
      rowHasError = true;
    }

    const cat = catByCode.get(catCode);
    if (!cat) {
      errors.push({
        sheetName: "Product Master",
        rowNumber: mRow.rowNumber,
        columnName: "category_code*",
        skuRef: parentSku,
        severity: "ERROR",
        message: `Unknown category_code "${catCode}". Check Dropdown Values sheet.`,
      });
      rowHasError = true;
    }

    // Gather variants for this parent_sku
    const pVariants = variantRows.filter(
      (v) => (v.data["parent_sku*"] || "").toUpperCase() === parentSku
    );
    if (pVariants.length === 0) {
      errors.push({
        sheetName: "Product Variants",
        rowNumber: mRow.rowNumber,
        columnName: "parent_sku*",
        skuRef: parentSku,
        severity: "ERROR",
        message: `No variant rows found for parent_sku "${parentSku}".`,
      });
      rowHasError = true;
    }

    const parsedVariants: any[] = [];
    let gstRate = 12;
    let hsnCode = "95030090";

    for (const vRow of pVariants) {
      const vd = vRow.data;
      const vSku = (vd["variant_sku*"] || "").toUpperCase();
      const sellingPrice = Number(vd["selling_price*"] || 0);
      const mrp = vd["mrp*"] ? Number(vd["mrp*"]) : null;
      const qty = Number(vd["available_quantity*"] ?? 0);

      if (!vSku) {
        errors.push({
          sheetName: "Product Variants",
          rowNumber: vRow.rowNumber,
          columnName: "variant_sku*",
          skuRef: parentSku,
          severity: "ERROR",
          message: "Variant SKU is required.",
        });
        rowHasError = true;
        continue;
      }
      if (seenVariantSkus.has(vSku)) {
        errors.push({
          sheetName: "Product Variants",
          rowNumber: vRow.rowNumber,
          columnName: "variant_sku*",
          skuRef: vSku,
          severity: "ERROR",
          message: `Duplicate variant_sku "${vSku}" in workbook.`,
        });
        rowHasError = true;
        continue;
      }
      seenVariantSkus.add(vSku);

      if (Number.isNaN(sellingPrice) || sellingPrice < 0) {
        errors.push({
          sheetName: "Product Variants",
          rowNumber: vRow.rowNumber,
          columnName: "selling_price*",
          skuRef: vSku,
          severity: "ERROR",
          message: "Selling price must be a non-negative number.",
        });
        rowHasError = true;
      }

      const pi = pricingByVariantSku.get(vSku) || {};
      if (pi["gst_rate*"]) gstRate = Number(pi["gst_rate*"]) || 12;
      if (pi["hsn_code*"]) hsnCode = pi["hsn_code*"];

      parsedVariants.push({
        sku: vSku,
        variantName: vd["variant_name*"] || "Standard",
        color: vd["color"] || null,
        sizeOrStyle: vd["size_or_style"] || null,
        packCount: Number(vd["pack_count"] || 1),
        barcode: vd["barcode_ean"] || vSku,
        mrp,
        sellingPrice,
        promotionalPrice: vd["promotional_price"] ? Number(vd["promotional_price"]) : null,
        costPrice: Number(pi["purchase_cost"] || 0),
        packagingCost: Number(pi["packaging_cost"] || 0),
        shippingCost: Number(pi["shipping_cost"] || 0),
        availableQuantity: Number.isNaN(qty) ? 0 : qty,
        reorderThreshold: Number(vd["reorder_threshold"] || 5),
        warehouseName: pi["warehouse_name"] || null,
        binRackLocation: pi["bin_rack_location"] || null,
        batchNumber: pi["batch_number"] || null,
        isActive: vd["is_active*"]?.toLowerCase() !== "false",
      });
    }

    // Dynamic attributes validation
    const pAttrs = attrRows.filter(
      (a) => (a.data["parent_sku*"] || "").toUpperCase() === parentSku
    );
    const dynObj: Record<string, unknown> = {};
    for (const ar of pAttrs) {
      const code = ar.data["attribute_code*"];
      if (code) dynObj[code] = ar.data["attribute_value*"];
    }
    if (cat) {
      const effAttrs = await getEffectiveCategoryAttributes(cat.id);
      const dynRes = validateDynamicAttributes(effAttrs, dynObj);
      if (!dynRes.valid) {
        for (const issue of dynRes.errors) {
          errors.push({
            sheetName: "Category Attributes",
            rowNumber: mRow.rowNumber,
            columnName: issue.code,
            skuRef: parentSku,
            severity: d["status*"] === "ACTIVE" ? "ERROR" : "WARNING",
            message: issue.message,
          });
          if (d["status*"] === "ACTIVE") rowHasError = true;
        }
      }
    }

    // Compliance verification evidence check
    const compRow = complianceRows.find(
      (c) => (c.data["parent_sku*"] || "").toUpperCase() === parentSku
    )?.data;
    if (
      compRow?.["verification_status"] === "VERIFIED" &&
      !compRow?.["document_url"] &&
      !compRow?.["bis_licence_ref"]
    ) {
      errors.push({
        sheetName: "Compliance",
        rowNumber: mRow.rowNumber,
        columnName: "verification_status",
        skuRef: parentSku,
        severity: "ERROR",
        message: "Compliance cannot be VERIFIED without bis_licence_ref or document_url.",
      });
      rowHasError = true;
    }

    if (!rowHasError && cat) {
      const pMedia = mediaRows
        .filter((m) => (m.data["parent_sku*"] || "").toUpperCase() === parentSku)
        .map((m, idx) => ({
          mediaType: (m.data["media_type*"] || "ADDITIONAL") as any,
          url: m.data["media_url*"],
          altText: m.data["alt_text"] || name,
          sortOrder: Number(m.data["sort_order*"] ?? idx),
          isPrimary: m.data["is_primary"]?.toLowerCase() === "true",
        }));

      const shipRow = shippingRows.find(
        (s) => (s.data["parent_sku*"] || "").toUpperCase() === parentSku
      )?.data;

      const pChannels = channelRows
        .filter((ch) => (ch.data["parent_sku*"] || "").toUpperCase() === parentSku)
        .map((ch) => ({
          channel: ch.data["channel*"] as any,
          externalListingId: ch.data["external_listing_id"] || null,
          titleOverride: ch.data["title_override"] || null,
          descriptionOverride: ch.data["description_override"] || null,
          priceOverride: ch.data["price_override"] ? Number(ch.data["price_override"]) : null,
          promoPriceOverride: ch.data["promo_price_override"]
            ? Number(ch.data["promo_price_override"])
            : null,
          channelCategory: ch.data["channel_category"] || null,
          publicationStatus: (ch.data["publication_status*"] || "DRAFT") as any,
        }));

      validProducts.push({
        rowNumber: mRow.rowNumber,
        parentSku,
        productCode: d["product_code*"] || undefined,
        name,
        categoryCode: catCode,
        brand: d["brand"] || "Toyque",
        manufacturer: d["manufacturer"] || undefined,
        modelNumber: d["model_number"] || undefined,
        productType: (d["product_type*"] || "SIMPLE") as PimProductType,
        shortDescription: d["short_description"] || undefined,
        description: d["long_description"] || undefined,
        highlights: (d["highlights"] || "").split("|").map((s) => s.trim()).filter(Boolean),
        targetAgeGroup: d["age_group*"] || "All Ages",
        countryOfOrigin: d["country_of_origin*"] || "India",
        status: (d["status*"] || "DRAFT") as PimProductStatus,
        boxContents: (d["box_contents"] || "").split("|").map((s) => s.trim()).filter(Boolean),
        warrantySummary: d["warranty_summary"] || undefined,
        lengthCm: d["length_cm"] ? Number(d["length_cm"]) : undefined,
        widthCm: d["width_cm"] ? Number(d["width_cm"]) : undefined,
        heightCm: d["height_cm"] ? Number(d["height_cm"]) : undefined,
        netWeightGrams: d["net_weight_g"] ? Number(d["net_weight_g"]) : undefined,
        material: d["material"] || undefined,
        color: d["colour"] || undefined,
        finish: d["finish"] || undefined,
        pieceCount: d["piece_count"] ? Number(d["piece_count"]) : undefined,
        gstRate,
        hsnCode,
        dynamicAttributes: dynObj,
        variants: parsedVariants,
        media: pMedia,
        compliance: compRow
          ? {
              bisApplicable: compRow["bis_applicable*"]?.toLowerCase() === "true",
              bisLicenceRef: compRow["bis_licence_ref"] || null,
              verificationStatus: (compRow["verification_status"] || "UNVERIFIED") as any,
              manufacturerImporter: compRow["manufacturer_importer*"] || null,
              ageWarning: compRow["age_warning"] || null,
              chokingHazard: compRow["choking_hazard"]?.toLowerCase() === "true",
              smallPartsWarning: compRow["small_parts_warning"]?.toLowerCase() === "true",
              documentUrls: compRow["document_url"] ? [compRow["document_url"]] : [],
            }
          : undefined,
        shipping: shipRow
          ? {
              packageLengthCm: shipRow["pkg_length_cm*"] ? Number(shipRow["pkg_length_cm*"]) : null,
              packageWidthCm: shipRow["pkg_width_cm*"] ? Number(shipRow["pkg_width_cm*"]) : null,
              packageHeightCm: shipRow["pkg_height_cm*"] ? Number(shipRow["pkg_height_cm*"]) : null,
              actualWeightGrams: shipRow["actual_weight_g*"]
                ? Number(shipRow["actual_weight_g*"])
                : null,
              shippingClass: (shipRow["shipping_class*"] || "STANDARD") as any,
              isFragile: shipRow["fragile_flag"]?.toLowerCase() === "true",
              dispatchSlaHours: Number(shipRow["dispatch_sla_hours"] || 24),
              returnWindowDays: Number(shipRow["return_window_days"] || 7),
            }
          : undefined,
        channelListings: pChannels,
      });
    }
  }

  const errorCount = errors.filter((e) => e.severity === "ERROR").length;
  const warningCount = errors.filter((e) => e.severity === "WARNING").length;

  const job = await prisma.pimImportJob.create({
    data: {
      fileName: params.fileName,
      templateVersion: PIM_TEMPLATE_VERSION,
      status: PimImportStatus.PREVIEW_READY,
      totalRows: masterRows.length,
      validRows: validProducts.length,
      warningRows: warningCount,
      errorRows: errorCount,
      payloadJson: validProducts as unknown as Prisma.InputJsonValue,
      uploadedById: params.uploadedById,
      errors: {
        create: errors.map((e) => ({
          sheetName: e.sheetName,
          rowNumber: e.rowNumber,
          columnName: e.columnName,
          skuRef: e.skuRef || null,
          severity: e.severity,
          message: e.message,
        })),
      },
    },
    include: { errors: true },
  });

  return job;
}

/**
 * Commit a validated PimImportJob synchronously (<= 100 products) or enqueue to OutboxWorker (> 100).
 */
export async function commitPimImportJob(params: {
  jobId: string;
  importMode: PimImportMode;
  requireAllValid: boolean;
  actorId: string;
}) {
  const job = await prisma.pimImportJob.findUnique({ where: { id: params.jobId } });
  if (!job) throw new NotFoundError("PimImportJob", params.jobId);

  if (job.status === PimImportStatus.COMPLETED) {
    return job;
  }
  if (params.requireAllValid && job.errorRows > 0) {
    throw new ValidationError(
      `Import blocked: ${job.errorRows} validation error(s) found and "Require all rows valid" is enabled.`
    );
  }

  const bundles = (job.payloadJson as unknown as ParsedProductBundle[]) || [];
  if (bundles.length > 100) {
    await prisma.$transaction(async (tx) => {
      await tx.pimImportJob.update({
        where: { id: job.id },
        data: {
          importMode: params.importMode,
          requireAllValid: params.requireAllValid,
          status: PimImportStatus.QUEUED,
        },
      });
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.PIM_BULK_IMPORT,
          payload: {
            jobId: job.id,
            importMode: params.importMode,
            actorId: params.actorId,
          },
        },
      });
    });
    return prisma.pimImportJob.findUnique({ where: { id: job.id } });
  }

  return executePimImportBundles(job.id, params.importMode, params.actorId);
}

export async function executePimImportBundles(
  jobId: string,
  importMode: PimImportMode,
  actorId: string
) {
  const job = await prisma.pimImportJob.findUnique({ where: { id: jobId } });
  if (!job) throw new NotFoundError("PimImportJob", jobId);

  await prisma.pimImportJob.update({
    where: { id: jobId },
    data: { status: PimImportStatus.PROCESSING, importMode },
  });

  const categories = await prisma.productCategory.findMany();
  const catByCode = new Map<string, string>();
  for (const c of categories) {
    if (c.code) catByCode.set(c.code.toUpperCase(), c.id);
    catByCode.set(c.slug.toUpperCase(), c.id);
  }

  const bundles = (job.payloadJson as unknown as ParsedProductBundle[]) || [];
  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const b of bundles) {
    try {
      const existing = await prisma.product.findFirst({
        where: { parentSku: b.parentSku },
        select: { id: true },
      });

      if (existing && importMode === PimImportMode.CREATE_ONLY) {
        skippedCount += 1;
        continue;
      }
      if (!existing && importMode === PimImportMode.UPDATE_EXISTING) {
        skippedCount += 1;
        continue;
      }

      const categoryId = catByCode.get(b.categoryCode);
      if (!categoryId) {
        failedCount += 1;
        continue;
      }

      await upsertPimProduct(
        {
          id: existing?.id,
          productCode: b.productCode,
          parentSku: b.parentSku,
          name: b.name,
          categoryId,
          brand: b.brand,
          manufacturer: b.manufacturer,
          modelNumber: b.modelNumber,
          productType: b.productType,
          shortDescription: b.shortDescription,
          description: b.description,
          highlights: b.highlights,
          targetAgeGroup: b.targetAgeGroup,
          countryOfOrigin: b.countryOfOrigin,
          status: b.status,
          boxContents: b.boxContents,
          warrantySummary: b.warrantySummary,
          lengthCm: b.lengthCm,
          widthCm: b.widthCm,
          heightCm: b.heightCm,
          netWeightGrams: b.netWeightGrams,
          material: b.material,
          color: b.color,
          finish: b.finish,
          pieceCount: b.pieceCount,
          gstRate: b.gstRate,
          hsnCode: b.hsnCode,
          dynamicAttributes: b.dynamicAttributes,
          variants: b.variants,
          media: b.media,
          compliance: b.compliance,
          shipping: b.shipping,
          channelListings: b.channelListings,
        },
        actorId
      );

      if (existing) updatedCount += 1;
      else createdCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  return prisma.pimImportJob.update({
    where: { id: jobId },
    data: {
      status: PimImportStatus.COMPLETED,
      createdCount,
      updatedCount,
      skippedCount,
      failedCount,
      completedAt: new Date(),
    },
    include: { errors: true },
  });
}
