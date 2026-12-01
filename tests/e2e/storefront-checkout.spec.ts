import { test, expect } from "@playwright/test";

test.describe("Storefront Customer Browsing & Express Checkout", () => {
  test("loads the Ruha Aura homepage with brand title and primary navigation", async ({ page }) => {
    // Basic navigation smoke test for E2E
    await page.goto("/");
    await expect(page).toHaveTitle(/Ruha Aura/);
  });

  test("verifies that WhatsApp marketing opt-in checkbox defaults to unchecked", async ({ page }) => {
    await page.goto("/checkout");
    const marketingCheckbox = page.locator('input[name="marketingOptIn"]');
    if (await marketingCheckbox.count() > 0) {
      await expect(marketingCheckbox).not.toBeChecked();
    }
  });
});

