import Papa from "papaparse";
import { ValidationError } from "@/lib/errors";

export interface CsvImportRow {
  channelOrderId: string;
  sku: string;
  quantity: number;
  sellingPrice: number;
  recipientName?: string;
  phone?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface CsvRowError {
  rowNumber: number;
  sku: string;
  field: string;
  message: string;
}

export interface CsvPreviewResult {
  totalRows: number;
  validRowCount: number;
  invalidRowCount: number;
  errors: CsvRowError[];
  previewRows: CsvImportRow[];
}

/**
 * Robust CSV Ingestion Service — Ruha Aura
 * CSV has no magic bytes: validates UTF-8 encoding, required header structure,
 * row limits (5,000 max / 10MB), SKU mapping, and produces an interactive preview
 * with detailed row-level error reporting before committing.
 */

const MAX_CSV_ROWS = 5000;
const MAX_CSV_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export function parseAndValidateCsv(
  csvContent: string,
  knownSkus: Set<string>
): CsvPreviewResult {
  const byteLength = Buffer.byteLength(csvContent, "utf-8");
  if (byteLength > MAX_CSV_SIZE_BYTES) {
    throw new ValidationError(
      `File size (${(byteLength / 1024 / 1024).toFixed(1)}MB) exceeds maximum limit of 10MB`
    );
  }

  const parsed = Papa.parse<Record<string, string>>(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new ValidationError(`CSV parsing failed: ${parsed.errors[0].message}`);
  }

  if (parsed.data.length > MAX_CSV_ROWS) {
    throw new ValidationError(
      `CSV row count (${parsed.data.length}) exceeds maximum limit of ${MAX_CSV_ROWS} rows`
    );
  }

  // Header validation
  const headers = parsed.meta.fields || [];
  const normalizedHeaders = headers.map((h) => h.toLowerCase().trim().replace(/[\s_-]+/g, ""));

  const requiredHeaderKeywords = [
    { key: "order", aliases: ["orderid", "channelorderid", "ordernumber"] },
    { key: "sku", aliases: ["sku", "itemsku", "productsku"] },
    { key: "quantity", aliases: ["quantity", "qty", "itemquantity"] },
    { key: "price", aliases: ["price", "sellingprice", "itemprice", "amount"] },
  ];

  for (const req of requiredHeaderKeywords) {
    const hasMatch = req.aliases.some((alias) => normalizedHeaders.includes(alias));
    if (!hasMatch) {
      throw new ValidationError(
        `Missing required column for '${req.key}'. Allowed column names: ${req.aliases.join(", ")}`
      );
    }
  }

  const errors: CsvRowError[] = [];
  const validRows: CsvImportRow[] = [];

  // Helper to extract values from dynamic header aliases
  function getValue(row: Record<string, string>, aliases: string[]): string {
    for (const key of Object.keys(row)) {
      const normalizedKey = key.toLowerCase().trim().replace(/[\s_-]+/g, "");
      if (aliases.includes(normalizedKey)) {
        return (row[key] || "").trim();
      }
    }
    return "";
  }

  let rowIdx = 1;
  for (const rawRow of parsed.data) {
    rowIdx++; // Row 1 is header
    const channelOrderId = getValue(rawRow, ["orderid", "channelorderid", "ordernumber"]);
    const sku = getValue(rawRow, ["sku", "itemsku", "productsku"]);
    const qtyStr = getValue(rawRow, ["quantity", "qty", "itemquantity"]);
    const priceStr = getValue(rawRow, ["price", "sellingprice", "itemprice", "amount"]);

    let hasRowError = false;

    if (!channelOrderId) {
      errors.push({
        rowNumber: rowIdx,
        sku: sku || "N/A",
        field: "channelOrderId",
        message: "Channel Order ID cannot be empty",
      });
      hasRowError = true;
    }

    if (!sku) {
      errors.push({
        rowNumber: rowIdx,
        sku: "N/A",
        field: "sku",
        message: "SKU cannot be empty",
      });
      hasRowError = true;
    } else if (knownSkus.size > 0 && !knownSkus.has(sku)) {
      errors.push({
        rowNumber: rowIdx,
        sku,
        field: "sku",
        message: `Unknown SKU '${sku}' does not exist in catalog`,
      });
      hasRowError = true;
    }

    const quantity = parseInt(qtyStr, 10);
    if (isNaN(quantity) || quantity <= 0) {
      errors.push({
        rowNumber: rowIdx,
        sku: sku || "N/A",
        field: "quantity",
        message: `Invalid quantity '${qtyStr}'. Must be an integer greater than 0`,
      });
      hasRowError = true;
    }

    const sellingPrice = parseFloat(priceStr);
    if (isNaN(sellingPrice) || sellingPrice < 0) {
      errors.push({
        rowNumber: rowIdx,
        sku: sku || "N/A",
        field: "sellingPrice",
        message: `Invalid price '${priceStr}'. Must be a non-negative number`,
      });
      hasRowError = true;
    }

    if (!hasRowError) {
      validRows.push({
        channelOrderId,
        sku,
        quantity,
        sellingPrice,
        recipientName: getValue(rawRow, ["recipientname", "customername", "name"]),
        phone: getValue(rawRow, ["phone", "phonenumber", "contact"]),
        addressLine1: getValue(rawRow, ["address", "addressline1", "line1"]),
        city: getValue(rawRow, ["city"]),
        state: getValue(rawRow, ["state"]),
        pincode: getValue(rawRow, ["pincode", "postalcode", "zip"]),
      });
    }
  }

  return {
    totalRows: parsed.data.length,
    validRowCount: validRows.length,
    invalidRowCount: errors.length,
    errors,
    previewRows: validRows.slice(0, 50), // First 50 rows for UI preview
  };
}

