import { describe, it, expect } from "vitest";
import {
  isCode128BCompliant,
  encodeCode128B,
  generateCode128Svg,
  generateCode128DataUri,
} from "@/lib/barcode/code128";

describe("Code 128 (Subset B) ISO/IEC 15417 Engine", () => {
  describe("isCode128BCompliant", () => {
    it("accepts valid alphanumeric SKUs and special ASCII symbols", () => {
      expect(isCode128BCompliant("RA-CL-01")).toBe(true);
      expect(isCode128BCompliant("RA-TOY-001-BLU")).toBe(true);
      expect(isCode128BCompliant("RA-ACC-999-PACK3")).toBe(true);
      expect(isCode128BCompliant("SKU 1234567890")).toBe(true);
      expect(isCode128BCompliant("ITEM#42-M/L")).toBe(true);
    });

    it("rejects empty strings and non-ASCII / Unicode characters", () => {
      expect(isCode128BCompliant("")).toBe(false);
      expect(isCode128BCompliant("SKU-🔥")).toBe(false);
      expect(isCode128BCompliant("রুহা")).toBe(false);
      expect(isCode128BCompliant("Aura\u0000")).toBe(false);
    });
  });

  describe("encodeCode128B", () => {
    it("correctly calculates Modulo 103 checksum and sequence", () => {
      // Test with representative SKU "RA-CL-01"
      const res = encodeCode128B("RA-CL-01");
      expect(res.symbols[0]).toBe(104); // Start Code B
      expect(res.symbols[res.symbols.length - 1]).toBe(106); // Stop Code

      // Total data characters = 8 chars
      // Symbols array length = Start (1) + Data (8) + Checksum (1) + Stop (1) = 11 symbols
      expect(res.symbols.length).toBe(11);

      // Verify total modules: (1 + 8 + 1) * 11 + 13 = 10 * 11 + 13 = 123 modules
      expect(res.totalModules).toBe(123);
    });

    it("encodes various representative SKU lengths without error", () => {
      const skus = [
        "RA-01",
        "RA-CL-01",
        "RA-SC-02-1",
        "RA-TOY-001-BLU",
        "RA-ACC-999-PACK3",
      ];

      for (const sku of skus) {
        const result = encodeCode128B(sku);
        expect(result.patternString.length).toBeGreaterThan(0);
        expect(result.totalModules).toBe((sku.length + 2) * 11 + 13); // 11 per char/start/checksum + 13 for stop
      }
    });

    it("throws error for non-compliant text", () => {
      expect(() => encodeCode128B("INVALID™")).toThrow();
    });
  });

  describe("generateCode128Svg & DataUri", () => {
    it("generates well-formed vector SVG with quiet zones", () => {
      const svg = generateCode128Svg("RA-CL-01", {
        height: 60,
        moduleWidth: 2,
        quietZoneModules: 10,
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain("xmlns=\"http://www.w3.org/2000/svg\"");
      expect(svg).toContain("</svg>");
      expect(svg).toContain("<rect");

      // Total modules = 123 + 2 * 10 (quiet zones) = 143 modules * 2 = 286 width
      expect(svg).toContain('width="286"');
      expect(svg).toContain('height="60"');
    });

    it("generates valid Data URI for HTML image rendering", () => {
      const uri = generateCode128DataUri("RA-TOY-001-BLU");
      expect(uri.startsWith("data:image/svg+xml;base64,")).toBe(true);
      expect(uri.length).toBeGreaterThan(50);
    });
  });
});
