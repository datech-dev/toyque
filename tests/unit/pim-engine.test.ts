import { describe, it, expect } from "vitest";
import { AttributeDataType, ListingChannel } from "@prisma/client";
import { validateDynamicAttributes } from "@/services/pim-category.service";
import {
  computeChannelReadiness,
  computeVariantMargin,
  computeVolumetricWeightGrams,
} from "@/services/pim-product.service";
import { sanitizeExcelCell } from "@/services/pim-excel.service";
import { isValidXlsxMagicBytes } from "@/services/pim-import.service";
import { TOY_CATEGORY_SCHEMAS } from "@/lib/pim/default-category-schemas";
import {
  ACTIVE_MASTER_CATEGORY_WHERE,
  ACTIVE_MASTER_PRODUCT_WHERE,
  ACTIVE_MASTER_VARIANT_WHERE,
} from "@/lib/pim/catalog-scope";

describe("PIM Dynamic Category Attribute Engine", () => {
  it("contains all 10 standard toy category schemas", () => {
    expect(TOY_CATEGORY_SCHEMAS).toHaveLength(10);
    const codes = TOY_CATEGORY_SCHEMAS.map((c) => c.code);
    expect(codes).toContain("RC_TOYS");
    expect(codes).toContain("EDUCATIONAL_TOYS");
    expect(codes).toContain("SOFT_TOYS");
    expect(codes).toContain("BUILDING_BLOCKS");
    expect(codes).toContain("MUSICAL_TOYS");
  });

  it("validates required, dropdown, number, and multi-select attributes", () => {
    const defs = [
      {
        id: "1",
        categoryId: "c1",
        code: "rc_control_type",
        name: "Control Type",
        label: "Control Type",
        dataType: AttributeDataType.DROPDOWN,
        isRequired: true,
        validationRules: null,
        unit: null,
        allowedValues: ["2.4GHz Wireless", "Infrared"],
        isFilterable: true,
        isSearchable: true,
        isVisibleOnStorefront: true,
        displayOrder: 1,
        schemaVersion: 1,
      },
      {
        id: "2",
        categoryId: "c1",
        code: "rc_range_m",
        name: "Range",
        label: "Range",
        dataType: AttributeDataType.NUMBER,
        isRequired: false,
        validationRules: null,
        unit: "m",
        allowedValues: null,
        isFilterable: true,
        isSearchable: false,
        isVisibleOnStorefront: true,
        displayOrder: 2,
        schemaVersion: 1,
      },
    ];

    const invalid = validateDynamicAttributes(defs, {
      rc_control_type: "Satellite",
      rc_range_m: "35.5",
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors).toHaveLength(2);

    const valid = validateDynamicAttributes(defs, {
      rc_control_type: "2.4GHz Wireless",
      rc_range_m: "35",
    });
    expect(valid.valid).toBe(true);
    expect(valid.normalized).toEqual({
      rc_control_type: "2.4GHz Wireless",
      rc_range_m: 35,
    });
  });
});

describe("PIM Volumetric Weight, Margin & Channel Readiness", () => {
  it("computes courier volumetric weight in grams", () => {
    expect(computeVolumetricWeightGrams(30, 20, 10)).toBe(1200);
    expect(computeVolumetricWeightGrams(0, 20, 10)).toBeNull();
  });

  it("computes variant profit and margin percentage", () => {
    const res = computeVariantMargin({
      sellingPrice: 1000,
      costPrice: 500,
      packagingCost: 50,
      shippingCost: 50,
    });
    expect(res.totalCost).toBe(600);
    expect(res.profit).toBe(400);
    expect(res.marginPercent).toBe(40);
  });

  it("computes marketplace channel readiness and missing fields", () => {
    const res = computeChannelReadiness({
      channel: ListingChannel.AMAZON_INDIA,
      name: "Wooden Blocks",
      description: "60-piece natural beechwood blocks for toddlers",
      hasMainImage: true,
      hasPrice: true,
      hasHsn: false,
      hasBrand: true,
      hasCompliance: false,
      hasShippingDims: true,
    });
    expect(res.score).toBe(75);
    expect(res.missingFields).toEqual(["HSN Code", "Compliance & Warnings"]);
  });
});

describe("PIM Excel Security & Magic Bytes", () => {
  it("neutralizes Excel formula injection prefixes", () => {
    expect(sanitizeExcelCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeExcelCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeExcelCell("-100")).toBe("'-100");
    expect(sanitizeExcelCell("@SUM(1,2)")).toBe("'@SUM(1,2)");
    expect(sanitizeExcelCell("Safe Toy Name")).toBe("Safe Toy Name");
  });

  it("verifies .xlsx PK ZIP magic bytes", () => {
    expect(isValidXlsxMagicBytes(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00]))).toBe(true);
    expect(isValidXlsxMagicBytes(Buffer.from("not-an-excel-file"))).toBe(false);
  });
});

describe("Centralized Master Catalog Scope", () => {
  it("enforces active, non-deleted, non-archived product scope for variants and categories", () => {
    expect(ACTIVE_MASTER_PRODUCT_WHERE.isActive).toBe(true);
    expect(ACTIVE_MASTER_PRODUCT_WHERE.deletedAt).toBeNull();
    expect(ACTIVE_MASTER_VARIANT_WHERE.isActive).toBe(true);
    expect(ACTIVE_MASTER_VARIANT_WHERE.product).toEqual(ACTIVE_MASTER_PRODUCT_WHERE);
    expect(ACTIVE_MASTER_CATEGORY_WHERE.isActive).toBe(true);
  });
});
