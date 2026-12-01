import { describe, it, expect } from "vitest";

describe("Barcode & SKU Formatting (Code 128 Thermal Specs)", () => {
  it("formats SKU correctly with category prefix and numeric identifier", () => {
    const formatSku = (categoryPrefix: string, id: number) => {
      const padded = String(id).padStart(2, "0");
      return `RA-${categoryPrefix}-${padded}`;
    };

    expect(formatSku("CL", 1)).toBe("RA-CL-01");
    expect(formatSku("SC", 2)).toBe("RA-SC-02");
    expect(formatSku("BR", 15)).toBe("RA-BR-15");
  });

  it("validates Code 128 barcode character set compliance", () => {
    // Code 128 accepts standard ASCII characters 32-126
    const isCode128Compliant = (text: string) => {
      return /^[\x20-\x7E]+$/.test(text);
    };

    expect(isCode128Compliant("RA-CL-01")).toBe(true);
    expect(isCode128Compliant("RA-SC-02-1")).toBe(true);
    expect(isCode128Compliant("RA-CL-01-🔥")).toBe(false); // Non-ASCII emoji rejected
  });
});

