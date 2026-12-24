import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";

export const MAX_BULK_EXCEL_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_BULK_EXCEL_ROWS = 5000;

export interface ParsedBulkRow {
  rowNumber: number;
  code: string | null;
  name: string;
  category: string;
  bulkPrice: number;
  moq: number;
  mrp: number | null;
  packSize: string | null;
  leadTimeDays: number;
  leadTimeLabel: string | null;
  targetAgeGroup: string | null;
  description: string | null;
  supplierName: string | null;
  supplierCost: number | null;
  imageUrl: string | null;
  isAvailable: boolean;
  isActive: boolean;
}

export interface BulkRowError {
  rowNumber: number;
  code: string | null;
  message: string;
}

export interface BulkParseResult {
  totalRows: number;
  validRows: ParsedBulkRow[];
  errors: BulkRowError[];
}

export const BULK_EXCEL_COLUMNS = [
  { key: "code", header: "code", width: 16 },
  { key: "name", header: "name", width: 32 },
  { key: "category", header: "category", width: 18 },
  { key: "bulk_price", header: "bulk_price", width: 14 },
  { key: "moq", header: "moq", width: 10 },
  { key: "mrp", header: "mrp", width: 12 },
  { key: "pack_size", header: "pack_size", width: 16 },
  { key: "lead_time_days", header: "lead_time_days", width: 16 },
  { key: "lead_time_label", header: "lead_time_label", width: 22 },
  { key: "target_age_group", header: "target_age_group", width: 18 },
  { key: "description", header: "description", width: 34 },
  { key: "supplier_name", header: "supplier_name", width: 22 },
  { key: "supplier_cost", header: "supplier_cost", width: 14 },
  { key: "is_available", header: "is_available", width: 14 },
  { key: "is_active", header: "is_active", width: 12 },
  { key: "image_url", header: "image_url", width: 32 },
] as const;

const HEADER_ALIASES: Record<string, string> = {
  code: "code",
  sku: "code",
  itemcode: "code",
  suppliercode: "code",
  productcode: "code",
  name: "name",
  productname: "name",
  title: "name",
  itemname: "name",
  category: "category",
  bulkprice: "bulk_price",
  wholesaleprice: "bulk_price",
  price: "bulk_price",
  moq: "moq",
  minqty: "moq",
  minimumorderquantity: "moq",
  mrp: "mrp",
  packsize: "pack_size",
  pack: "pack_size",
  leadtimedays: "lead_time_days",
  leadtime: "lead_time_days",
  leadtimelabel: "lead_time_label",
  dispatchtimeline: "lead_time_label",
  targetagegroup: "target_age_group",
  agegroup: "target_age_group",
  age: "target_age_group",
  description: "description",
  notes: "description",
  suppliername: "supplier_name",
  supplier: "supplier_name",
  suppliercost: "supplier_cost",
  costprice: "supplier_cost",
  cost: "supplier_cost",
  isavailable: "is_available",
  available: "is_available",
  isactive: "is_active",
  active: "is_active",
  visible: "is_active",
  imageurl: "image_url",
  image: "image_url",
  photo: "image_url",
  photourl: "image_url",
};

function normalizeHeader(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("hyperlink" in value && typeof value.hyperlink === "string") {
      return value.hyperlink.trim();
    }
    if ("result" in value && value.result !== undefined && value.result !== null) {
      return String(value.result).trim();
    }
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText
        .map((t) => t.text || "")
        .join("")
        .trim();
    }
  }
  return "";
}

function parseBooleanCell(raw: string, fallback: boolean): boolean {
  if (!raw) return fallback;
  const norm = raw.toLowerCase();
  if (["true", "yes", "y", "1"].includes(norm)) return true;
  if (["false", "no", "n", "0"].includes(norm)) return false;
  return fallback;
}

function parseOptionalNumber(raw: string): { valid: boolean; value: number | null } {
  if (!raw) return { valid: true, value: null };
  const cleaned = raw.replace(/[₹,\s]/g, "");
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return { valid: false, value: null };
  }
  return { valid: true, value: num };
}

/**
 * Generates a styled Excel (.xlsx) template for Bulk Catalog imports.
 */
export async function generateBulkTemplateWorkbook(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Toyque Bulk Portal";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Bulk Products");
  sheet.columns = BULK_EXCEL_COLUMNS.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E2251" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "left" };
  headerRow.height = 24;

  sheet.addRow({
    code: "RG-001",
    name: "Pastel Mini Stationery Gift Hamper",
    category: "Return Gifts",
    bulk_price: 65,
    moq: 25,
    mrp: 149,
    pack_size: "Single hamper",
    lead_time_days: 5,
    lead_time_label: "Ships in 5–7 days",
    target_age_group: "3-8 yrs",
    description: "Includes mini notebook, sticker sheet, eraser & pencil.",
    supplier_name: "Sample Wholesale Supplier",
    supplier_cost: 42,
    is_available: "TRUE",
    is_active: "TRUE",
    image_url: "",
  });

  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const help = workbook.addWorksheet("Instructions");
  help.columns = [
    { header: "Field / Step", key: "field", width: 24 },
    { header: "Details", key: "details", width: 72 },
  ];
  help.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  help.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E2251" },
  };
  help.addRows([
    {
      field: "code",
      details:
        "Unique item code (e.g. RG-001). Re-uploading with the same code updates the existing item instead of duplicating it. Also used to auto-match photos!",
    },
    {
      field: "name (required)",
      details: "Product title shown to approved bulk buyers on /bulk.",
    },
    {
      field: "bulk_price (required)",
      details: "Unit price in INR (numbers only, e.g. 65 or 65.50).",
    },
    {
      field: "moq",
      details: "Minimum order quantity per quote (minimum & default: 25 pcs).",
    },
    {
      field: "supplier_name / supplier_cost",
      details:
        "INTERNAL ONLY — visible in Dashboard → Bulk Catalog, NEVER shown to buyers on /bulk.",
    },
    {
      field: "How to Upload Photos",
      details:
        "Best way: Name each image after its item code (e.g. RG-001.jpg, RG-002.webp) and drop all images together in Dashboard → Bulk Catalog → Bulk Photos. You can also paste direct public URLs in image_url (avoid Google Drive links).",
    },
  ]);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Exports all Bulk Catalog items into a styled Excel (.xlsx) workbook
 * matching the import template columns so it can be edited and re-imported.
 */
export async function generateBulkExportWorkbook(): Promise<Buffer> {
  const rows = await prisma.bulkProduct.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Toyque Bulk Portal";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Bulk Products");
  sheet.columns = BULK_EXCEL_COLUMNS.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E2251" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "left" };
  headerRow.height = 24;

  for (const item of rows) {
    sheet.addRow({
      code: item.code ?? "",
      name: item.name,
      category: item.category,
      bulk_price: Number(item.bulkPrice.toFixed(2)),
      moq: item.moq,
      mrp: item.mrp !== null ? Number(item.mrp.toFixed(2)) : "",
      pack_size: item.packSize ?? "",
      lead_time_days: item.leadTimeDays,
      lead_time_label: item.leadTimeLabel ?? "",
      target_age_group: item.targetAgeGroup ?? "",
      description: item.description ?? "",
      supplier_name: item.supplierName ?? "",
      supplier_cost:
        item.supplierCost !== null ? Number(item.supplierCost.toFixed(2)) : "",
      is_available: item.isAvailable ? "TRUE" : "FALSE",
      is_active: item.isActive ? "TRUE" : "FALSE",
      image_url: item.imageUrl ?? "",
    });
  }

  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, rows.length + 1), column: BULK_EXCEL_COLUMNS.length },
  };

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Parses and validates a Bulk Catalog Excel (.xlsx) buffer.
 */
export async function parseBulkExcelBuffer(buffer: Buffer): Promise<BulkParseResult> {
  if (buffer.length > MAX_BULK_EXCEL_BYTES) {
    throw new Error("Excel file exceeds the 10 MB maximum size limit.");
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error("Excel workbook has no worksheets.");
  }

  const headerRow = sheet.getRow(1);
  const colIndexByField = new Map<string, number>();

  headerRow.eachCell((cell, colNumber) => {
    const raw = cellToString(cell.value);
    const alias = HEADER_ALIASES[normalizeHeader(raw)];
    if (alias && !colIndexByField.has(alias)) {
      colIndexByField.set(alias, colNumber);
    }
  });

  if (!colIndexByField.has("name") || !colIndexByField.has("bulk_price")) {
    throw new Error(
      "Missing required columns. Ensure row 1 includes at least 'name' and 'bulk_price' headers (download the template to be sure)."
    );
  }

  const validRows: ParsedBulkRow[] = [];
  const errors: BulkRowError[] = [];
  const seenCodes = new Set<string>();
  let totalRows = 0;

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;

    const getVal = (field: string): string => {
      const idx = colIndexByField.get(field);
      if (!idx) return "";
      return cellToString(row.getCell(idx).value);
    };

    const name = getVal("name");
    const rawCode = getVal("code");
    const rawPrice = getVal("bulk_price");

    // Skip fully blank trailing rows
    if (!name && !rawCode && !rawPrice) return;

    totalRows += 1;
    if (totalRows > MAX_BULK_EXCEL_ROWS) {
      errors.push({
        rowNumber,
        code: rawCode || null,
        message: `Row limit exceeded (max ${MAX_BULK_EXCEL_ROWS} rows per upload).`,
      });
      return;
    }

    const code = rawCode ? rawCode.toUpperCase() : null;

    if (!name || name.length < 2) {
      errors.push({
        rowNumber,
        code,
        message: "Product name is required (min 2 characters).",
      });
      return;
    }

    if (code) {
      if (seenCodes.has(code)) {
        errors.push({
          rowNumber,
          code,
          message: `Duplicate code "${code}" found multiple times in this Excel sheet.`,
        });
        return;
      }
      seenCodes.add(code);
    }

    const priceRes = parseOptionalNumber(rawPrice);
    if (!priceRes.valid || priceRes.value === null) {
      errors.push({
        rowNumber,
        code,
        message: `Invalid bulk_price "${rawPrice}". Must be a non-negative number.`,
      });
      return;
    }

    const rawMoq = getVal("moq");
    const moqRes = parseOptionalNumber(rawMoq);
    if (!moqRes.valid || (moqRes.value !== null && moqRes.value < 25)) {
      errors.push({
        rowNumber,
        code,
        message: `Invalid moq "${rawMoq}". Minimum order quantity is 25 pcs.`,
      });
      return;
    }

    const mrpRes = parseOptionalNumber(getVal("mrp"));
    if (!mrpRes.valid) {
      errors.push({
        rowNumber,
        code,
        message: "Invalid mrp. Must be a non-negative number.",
      });
      return;
    }

    const leadDaysRes = parseOptionalNumber(getVal("lead_time_days"));
    if (!leadDaysRes.valid) {
      errors.push({
        rowNumber,
        code,
        message: "Invalid lead_time_days. Must be a non-negative number.",
      });
      return;
    }

    const supplierCostRes = parseOptionalNumber(getVal("supplier_cost"));
    if (!supplierCostRes.valid) {
      errors.push({
        rowNumber,
        code,
        message: "Invalid supplier_cost. Must be a non-negative number.",
      });
      return;
    }

    const rawImageUrl = getVal("image_url");
    if (
      rawImageUrl &&
      !/^(\/|https?:\/\/)/i.test(rawImageUrl)
    ) {
      errors.push({
        rowNumber,
        code,
        message: "image_url must start with http://, https://, or /",
      });
      return;
    }

    validRows.push({
      rowNumber,
      code,
      name,
      category: getVal("category") || "Return Gifts",
      bulkPrice: priceRes.value,
      moq: moqRes.value !== null ? Math.floor(moqRes.value) : 25,
      mrp: mrpRes.value !== null && mrpRes.value > 0 ? mrpRes.value : null,
      packSize: getVal("pack_size") || null,
      leadTimeDays: leadDaysRes.value !== null ? Math.floor(leadDaysRes.value) : 5,
      leadTimeLabel: getVal("lead_time_label") || null,
      targetAgeGroup: getVal("target_age_group") || null,
      description: getVal("description") || null,
      supplierName: getVal("supplier_name") || null,
      supplierCost:
        supplierCostRes.value !== null && supplierCostRes.value > 0
          ? supplierCostRes.value
          : null,
      imageUrl: rawImageUrl || null,
      isAvailable: parseBooleanCell(getVal("is_available"), true),
      isActive: parseBooleanCell(getVal("is_active"), true),
    });
  });

  return { totalRows, validRows, errors };
}

/**
 * Computes how many valid rows will create new records vs update existing ones.
 */
export async function previewBulkImportPlan(validRows: ParsedBulkRow[]) {
  const codes = validRows
    .map((r) => r.code)
    .filter((c): c is string => Boolean(c));

  const existing = codes.length
    ? await prisma.bulkProduct.findMany({
        where: { code: { in: codes } },
        select: { code: true },
      })
    : [];

  const existingSet = new Set(
    existing.map((e) => e.code).filter((c): c is string => Boolean(c))
  );

  let toCreate = 0;
  let toUpdate = 0;

  for (const row of validRows) {
    if (row.code && existingSet.has(row.code)) {
      toUpdate += 1;
    } else {
      toCreate += 1;
    }
  }

  return { toCreate, toUpdate, existingCodes: existingSet };
}

/**
 * Upserts validated bulk product rows into `bulk_products`.
 * Preserves existing `imageUrl` on update if the Excel sheet leaves `image_url` blank.
 */
export async function commitBulkImportRows(validRows: ParsedBulkRow[]) {
  let createdCount = 0;
  let updatedCount = 0;
  let failedCount = 0;
  const rowErrors: BulkRowError[] = [];

  for (const row of validRows) {
    try {
      if (row.code) {
        const existing = await prisma.bulkProduct.findUnique({
          where: { code: row.code },
          select: { id: true },
        });

        const baseData = {
          name: row.name,
          category: row.category,
          bulkPrice: row.bulkPrice,
          moq: row.moq,
          mrp: row.mrp,
          packSize: row.packSize,
          leadTimeDays: row.leadTimeDays,
          leadTimeLabel: row.leadTimeLabel,
          targetAgeGroup: row.targetAgeGroup,
          description: row.description,
          supplierName: row.supplierName,
          supplierCost: row.supplierCost,
          isAvailable: row.isAvailable,
          isActive: row.isActive,
        };

        if (existing) {
          await prisma.bulkProduct.update({
            where: { id: existing.id },
            data: {
              ...baseData,
              // Only overwrite existing photo if Excel explicitly supplies a new URL
              ...(row.imageUrl ? { imageUrl: row.imageUrl } : {}),
            },
          });
          updatedCount += 1;
        } else {
          await prisma.bulkProduct.create({
            data: {
              code: row.code,
              ...baseData,
              imageUrl: row.imageUrl,
            },
          });
          createdCount += 1;
        }
      } else {
        await prisma.bulkProduct.create({
          data: {
            code: null,
            name: row.name,
            category: row.category,
            bulkPrice: row.bulkPrice,
            moq: row.moq,
            mrp: row.mrp,
            packSize: row.packSize,
            leadTimeDays: row.leadTimeDays,
            leadTimeLabel: row.leadTimeLabel,
            targetAgeGroup: row.targetAgeGroup,
            description: row.description,
            supplierName: row.supplierName,
            supplierCost: row.supplierCost,
            imageUrl: row.imageUrl,
            isAvailable: row.isAvailable,
            isActive: row.isActive,
          },
        });
        createdCount += 1;
      }
    } catch (err: unknown) {
      failedCount += 1;
      rowErrors.push({
        rowNumber: row.rowNumber,
        code: row.code,
        message: err instanceof Error ? err.message : "Database write failed.",
      });
    }
  }

  return { createdCount, updatedCount, failedCount, rowErrors };
}

/**
 * Matches uploaded photo filenames (without extension, case-insensitive)
 * against `bulk_products.code` and updates `imageUrl`.
 */
export async function linkBulkProductPhotos(
  entries: Array<{ filename: string; url: string }>
) {
  const matched: Array<{
    code: string;
    name: string;
    filename: string;
    url: string;
  }> = [];
  const unmatched: string[] = [];

  for (const entry of entries) {
    const baseName = entry.filename.replace(/\.[^/.]+$/, "").trim().toUpperCase();
    if (!baseName) {
      unmatched.push(entry.filename);
      continue;
    }

    const item = await prisma.bulkProduct.findUnique({
      where: { code: baseName },
      select: { id: true, code: true, name: true },
    });

    if (!item || !item.code) {
      unmatched.push(entry.filename);
      continue;
    }

    await prisma.bulkProduct.update({
      where: { id: item.id },
      data: { imageUrl: entry.url },
    });

    matched.push({
      code: item.code,
      name: item.name,
      filename: entry.filename,
      url: entry.url,
    });
  }

  return { matched, unmatched };
}
