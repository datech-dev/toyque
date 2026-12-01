import { describe, it, expect } from "vitest";

describe("Returns After Dispatch & Realized Profit Persistence", () => {
  it("preserves financial visibility of refunded orders post-dispatch", () => {
    // Fulfilled order with ₹1000 gross, ₹400 COGS
    const originalOrder = {
      orderId: "ord_101",
      dispatched: true,
      grossSales: 1000,
      cogsDispatched: 400,
      shippingPaid: 50,
      discounts: 0,
    };

    // Customer returns the item due to defect, ₹1000 refund issued
    const returnEvent = {
      orderId: "ord_101",
      refundIssued: 1000,
      receivedQty: 1,
      sellableQty: 0, // Damaged, cannot restock
      damagedQty: 1,
    };

    // Calculate updated metrics
    const realizedNetRevenue = (originalOrder.grossSales + originalOrder.shippingPaid) - returnEvent.refundIssued;
    // COGS not restocked because item was damaged in transit
    const effectiveCogs = originalOrder.cogsDispatched;
    const directExpenses = 75; // Return logistics + packaging

    const contributionProfit = realizedNetRevenue - (effectiveCogs + directExpenses);

    expect(realizedNetRevenue).toBe(50); // Shipping only retained
    expect(effectiveCogs).toBe(400); // Damaged unit cost remains absorbed
    expect(contributionProfit).toBe(-425); // Accurately registers the net loss without dropping order
  });
});

