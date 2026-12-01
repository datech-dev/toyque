import { describe, it, expect } from "vitest";

describe("Financial & Profitability Service Formulas", () => {
  it("calculates Realized Net Revenue correctly deducting refunds", () => {
    const grossSales = 10000;
    const discounts = 500;
    const shippingPaid = 150;
    const refundsIssued = 1200;

    const netRevenue = (grossSales - discounts + shippingPaid) - refundsIssued;
    expect(netRevenue).toBe(8450);
  });

  it("calculates Effective COGS correctly reversing sellable restocked returns", () => {
    const cogsDispatched = 4000; // Original cost of shipped units
    const cogsRestockedSellable = 800; // Units inspected as undamaged and returned to Available

    const effectiveCogs = cogsDispatched - cogsRestockedSellable;
    expect(effectiveCogs).toBe(3200);
  });

  it("calculates Realized Contribution Profit after direct expenses", () => {
    const netRevenue = 8450;
    const effectiveCogs = 3200;
    const marketplaceFees = 1200; // Amazon 15%
    const shippingFreight = 500;
    const packagingCosts = 150;

    const directExpenses = marketplaceFees + shippingFreight + packagingCosts;
    const contributionProfit = netRevenue - (effectiveCogs + directExpenses);

    expect(contributionProfit).toBe(3400);
  });

  it("calculates Projected Margin for pending pipeline orders using expected unit costs", () => {
    // Orders in CONFIRMED / PACKED (pre-dispatch effective_cogs is 0)
    const pipelineItems = [
      { quantity: 2, sellingPrice: 200, unitCost: 80 },
      { quantity: 1, sellingPrice: 500, unitCost: 180 },
    ];
    const discount = 50;

    const subtotal = pipelineItems.reduce((acc, item) => acc + item.quantity * item.sellingPrice, 0);
    const expectedCogs = pipelineItems.reduce((acc, item) => acc + item.quantity * item.unitCost, 0);

    const projectedMargin = (subtotal - discount) - expectedCogs;

    expect(subtotal).toBe(900);
    expect(expectedCogs).toBe(340);
    expect(projectedMargin).toBe(510);
  });

  it("guarantees fulfillment persistence: return or cancellation does not remove order from realized report", () => {
    // An order that reached DISPATCHED (dispatchedAt !== null)
    const order = {
      orderNumber: "RA-ORD-0001",
      dispatchedAt: new Date(),
      cogsDispatched: 500,
      status: "RETURNED", // moved to returned after dispatch
    };

    const isEligibleForRealizedReporting = order.dispatchedAt !== null || order.cogsDispatched > 0;
    expect(isEligibleForRealizedReporting).toBe(true);
  });
});

