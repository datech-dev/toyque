import { describe, it, expect, vi, beforeEach } from "vitest";
import ExcelJS from "exceljs";

const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    bulkProduct: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

import {
  generateBulkTemplateWorkbook,
  parseBulkExcelBuffer,
  linkBulkProductPhotos,
} from "@/services/bulk-excel.service";

describe("bulk-excel.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("generates a valid Excel template that parses back with the sample row", async () => {
    const buffer = await generateBulkTemplateWorkbook();
    const parsed = await parseBulkExcelBuffer(buffer);

    expect(parsed.totalRows).toBe(1);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.validRows[0]).toMatchObject({
      code: "RG-001",
      name: "Pastel Mini Stationery Gift Hamper",
      category: "Return Gifts",
      bulkPrice: 65,
      moq: 25,
      isAvailable: true,
      isActive: true,
    });
  });

  it("flags duplicate codes and invalid bulk_price rows", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Sheet1");
    ws.addRow(["code", "name", "bulk_price", "moq"]);
    ws.addRow(["rg-100", "Valid Gift", 50, 20]);
    ws.addRow(["RG-100", "Duplicate Code Gift", 60, 10]);
    ws.addRow(["RG-101", "Bad Price Gift", "abc", 10]);

    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    const parsed = await parseBulkExcelBuffer(buf);

    expect(parsed.totalRows).toBe(3);
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.validRows[0].code).toBe("RG-100");
    expect(parsed.errors).toHaveLength(2);
    expect(parsed.errors[0].rowNumber).toBe(3);
    expect(parsed.errors[1].rowNumber).toBe(4);
  });

  it("links uploaded photos by filename stem matching code case-insensitively", async () => {
    mockFindUnique.mockImplementation(async ({ where }: { where: { code: string } }) => {
      if (where.code === "RG-001") {
        return { id: "bp1", code: "RG-001", name: "Mini Hamper" };
      }
      return null;
    });
    mockUpdate.mockResolvedValue({});

    const result = await linkBulkProductPhotos([
      { filename: "rg-001.webp", url: "/api/uploads/bulk-products/abc.webp" },
      { filename: "unknown-999.jpg", url: "/api/uploads/bulk-products/xyz.jpg" },
    ]);

    expect(result.matched).toEqual([
      {
        code: "RG-001",
        name: "Mini Hamper",
        filename: "rg-001.webp",
        url: "/api/uploads/bulk-products/abc.webp",
      },
    ]);
    expect(result.unmatched).toEqual(["unknown-999.jpg"]);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });
});
