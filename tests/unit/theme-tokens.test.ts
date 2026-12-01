import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Design System & Theme Tokens", () => {
  const cssPath = path.resolve(__dirname, "../../src/app/globals.css");
  const cssContent = fs.readFileSync(cssPath, "utf-8");

  it("defines canonical brand background and foreground HEX tokens", () => {
    expect(cssContent).toContain("--background: #FDFBF7");
    expect(cssContent).toContain("--foreground: #1F2421");
    expect(cssContent).toContain("--primary: #1F2421");
  });

  it("separates text gold from decorative gold for WCAG AAA compliance", () => {
    expect(cssContent).toContain("--accent-gold-decorative: #D4AF37");
    expect(cssContent).toContain("--accent-gold-text: #9A6B00");
  });

  it("defines functional feedback tokens for fulfillment and status", () => {
    expect(cssContent).toContain("--success: #2D6A4F"); // Emerald
    expect(cssContent).toContain("--warning: #B45309"); // Amber
    expect(cssContent).toContain("--destructive: #C0392B"); // Ruby
    expect(cssContent).toContain("--whatsapp: #075E54"); // Forest Green (WCAG AAA)
  });

  it("defines channel badge color tokens", () => {
    expect(cssContent).toContain("--channel-direct: #4338CA");
    expect(cssContent).toContain("--channel-amazon: #B45309");
    expect(cssContent).toContain("--channel-meesho: #BE185D");
    expect(cssContent).toContain("--channel-whatsapp: #0F766E");
  });

  it("enforces prefers-reduced-motion overrides", () => {
    expect(cssContent).toContain("@media (prefers-reduced-motion: reduce)");
    expect(cssContent).toContain("animation-duration: 0.01ms !important");
    expect(cssContent).toContain(".badge-pulse");
  });

  it("verifies catalog images are present in public directory", () => {
    const catalogDir = path.resolve(__dirname, "../../public/products/catalog");
    expect(fs.existsSync(catalogDir)).toBe(true);
    const files = fs.readdirSync(catalogDir);
    expect(files.length).toBeGreaterThanOrEqual(210);
  });
});

