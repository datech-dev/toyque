import { describe, it, expect } from "vitest";
import { OrderStatus } from "@prisma/client";

describe("Ruha Aura Order Fulfillment & Delivery Logic", () => {
  it("should transition order status from DISPATCHED to DELIVERED with delivery timestamp", () => {
    const simulateDelivery = (
      currentStatus: OrderStatus,
      dispatchedAt: Date | null,
      deliveredAt: Date | null
    ) => {
      if (currentStatus === OrderStatus.DISPATCHED && deliveredAt) {
        return { status: OrderStatus.DELIVERED, deliveredAt };
      }
      return { status: currentStatus, deliveredAt: null };
    };

    const dispatchTime = new Date("2026-11-12T10:00:00Z");
    const deliveryTime = new Date("2026-11-14T14:30:00Z");

    const result = simulateDelivery(OrderStatus.DISPATCHED, dispatchTime, deliveryTime);
    expect(result.status).toBe(OrderStatus.DELIVERED);
    expect(result.deliveredAt).toEqual(deliveryTime);
  });

  it("should categorize orders by channel (Direct, Amazon, Meesho, POS)", () => {
    const orders = [
      { id: "o1", channel: "WEBSITE_DIRECT" },
      { id: "o2", channel: "AMAZON_INDIA" },
      { id: "o3", channel: "MEESHO" },
      { id: "o4", channel: "WEBSITE_DIRECT" },
      { id: "o5", channel: "POS_STORE" },
    ];

    const directCount = orders.filter((o) => o.channel === "WEBSITE_DIRECT").length;
    const amazonCount = orders.filter((o) => o.channel === "AMAZON_INDIA").length;
    const meeshoCount = orders.filter((o) => o.channel === "MEESHO").length;
    const posCount = orders.filter((o) => o.channel === "POS_STORE").length;

    expect(directCount).toBe(2);
    expect(amazonCount).toBe(1);
    expect(meeshoCount).toBe(1);
    expect(posCount).toBe(1);
  });
});
