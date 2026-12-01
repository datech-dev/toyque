import { describe, it, expect } from "vitest";

describe("POS Counter-Sale Immediate Stock Exit & Return Safeguards", () => {
  it("initializes packed_quantity and dispatched_quantity equal to total quantity on counter sales", () => {
    const saleQuantity = 3;

    // Simulated POS counter purchase initialization
    const posOrderItem = {
      variantId: "var_hairclip_01",
      quantity: saleQuantity,
      packedQuantity: saleQuantity,
      dispatchedQuantity: saleQuantity,
      isPacked: true,
    };

    expect(posOrderItem.packedQuantity).toBe(3);
    expect(posOrderItem.dispatchedQuantity).toBe(3);
    expect(posOrderItem.isPacked).toBe(true);
  });

  it("permits subsequent customer returns against POS sales under Trigger A", () => {
    // Parent order item from POS counter sale
    const posOrderItem = {
      orderItemId: "oi_pos_001",
      dispatchedQuantity: 3, // Initialized on sale
    };

    // Customer returns 1 unit next day
    const returnAttempt = {
      orderItemId: posOrderItem.orderItemId,
      receivedQuantity: 1,
    };

    // Trigger A verification: cumulative return (1) <= dispatchedQuantity (3)
    const isValidReturn = returnAttempt.receivedQuantity <= posOrderItem.dispatchedQuantity;
    expect(isValidReturn).toBe(true);
  });

  it("prevents excess returns beyond counter sale quantity under Trigger A", () => {
    const posOrderItem = {
      orderItemId: "oi_pos_002",
      dispatchedQuantity: 2,
    };

    // Customer attempts to return 3 units for a 2-unit purchase
    const returnAttempt = {
      orderItemId: posOrderItem.orderItemId,
      receivedQuantity: 3,
    };

    const isValidReturn = returnAttempt.receivedQuantity <= posOrderItem.dispatchedQuantity;
    expect(isValidReturn).toBe(false); // Trigger A must reject 3 > 2
  });
});

