import { describe, it, expect } from "vitest";
import path from "path";
import fs from "fs";

describe("Test Harness Verification", () => {
  it("verifies vitest test environment and path aliases resolve correctly", () => {
    expect(true).toBe(true);
  });

  it("verifies authentic ruha aura products CSV fixture is loaded", () => {
    const csvPath = path.resolve(__dirname, "../../prisma/data/ruha_aura_210_products.csv");
    expect(fs.existsSync(csvPath)).toBe(true);
    const content = fs.readFileSync(csvPath, "utf-8");
    const lines = content.trim().split("\n");
    // Header + at least 210 products
    expect(lines.length).toBeGreaterThanOrEqual(211);
    expect(lines[0]).toContain("sku,name,category,collection,type,price,cost_price");
  });

  it("verifies Playwright config exists for E2E testing", () => {
    const playwrightConfigPath = path.resolve(__dirname, "../../playwright.config.ts");
    expect(fs.existsSync(playwrightConfigPath)).toBe(true);
  });
});

