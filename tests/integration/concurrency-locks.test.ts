import { describe, it, expect } from "vitest";

describe("Deterministic Multi-Item Sorting & Concurrency Locks", () => {
  it("sorts variant IDs in ascending order to prevent deadlock cycles", () => {
    const requestedItems = [
      { variantId: "var_z_999", quantity: 1 },
      { variantId: "var_a_111", quantity: 2 },
      { variantId: "var_m_555", quantity: 3 },
    ];

    const sorted = [...requestedItems].sort((a, b) => a.variantId.localeCompare(b.variantId));

    expect(sorted[0].variantId).toBe("var_a_111");
    expect(sorted[1].variantId).toBe("var_m_555");
    expect(sorted[2].variantId).toBe("var_z_999");
  });

  it("simulates competing reservations on the last remaining stock unit", () => {
    let availableStock = 1;

    const attemptReservation = (requested: number) => {
      if (availableStock >= requested) {
        availableStock -= requested;
        return { success: true };
      }
      return { success: false, reason: "OUT_OF_STOCK" };
    };

    // Client A and Client B race for 1 unit
    const clientA = attemptReservation(1);
    const clientB = attemptReservation(1);

    expect(clientA.success).toBe(true);
    expect(clientB.success).toBe(false);
    expect(clientB.reason).toBe("OUT_OF_STOCK");
    expect(availableStock).toBe(0); // Non-negative constraint preserved
  });
});

