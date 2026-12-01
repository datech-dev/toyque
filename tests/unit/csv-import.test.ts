import { describe, it, expect } from "vitest";
import { parseAndValidateCsv } from "@/services/csv-import.service";
import { ValidationError } from "@/lib/errors";

describe("CSV Ingestion & Pre-Commit Validation", () => {
  const knownSkus = new Set(["RA-CL-01", "RA-CL-02", "RA-SC-01"]);

  it("successfully parses valid CSV with preview and zero errors", () => {
    const validCsv = `order_id,sku,quantity,price,customer_name\nAMZ-001,RA-CL-01,2,198,Priya S\nAMZ-002,RA-SC-01,1,40,Anita R`;

    const result = parseAndValidateCsv(validCsv, knownSkus);
    expect(result.totalRows).toBe(2);
    expect(result.validRowCount).toBe(2);
    expect(result.invalidRowCount).toBe(0);
    expect(result.previewRows.length).toBe(2);
    expect(result.previewRows[0].sku).toBe("RA-CL-01");
  });

  it("throws ValidationError when required columns are missing", () => {
    const invalidHeaderCsv = `order_id,random_column,notes\n1001,text,note`;

    expect(() => parseAndValidateCsv(invalidHeaderCsv, knownSkus)).toThrow(
      ValidationError
    );
    expect(() => parseAndValidateCsv(invalidHeaderCsv, knownSkus)).toThrow(
      /Missing required column for 'sku'/
    );
  });

  it("reports detailed row-level errors for unknown SKU and negative quantity without crashing", () => {
    const csvWithErrors = `order_id,sku,quantity,price\nORD-1,RA-CL-01,2,198\nORD-2,RA-UNKNOWN-99,1,100\nORD-3,RA-SC-01,-5,40`;

    const result = parseAndValidateCsv(csvWithErrors, knownSkus);
    expect(result.totalRows).toBe(3);
    expect(result.validRowCount).toBe(1);
    expect(result.invalidRowCount).toBe(2);

    const unknownSkuError = result.errors.find((e) => e.field === "sku");
    expect(unknownSkuError?.rowNumber).toBe(3);
    expect(unknownSkuError?.message).toContain("Unknown SKU 'RA-UNKNOWN-99'");

    const qtyError = result.errors.find((e) => e.field === "quantity");
    expect(qtyError?.rowNumber).toBe(4);
    expect(qtyError?.message).toContain("Invalid quantity '-5'");
  });
});

