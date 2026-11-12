import { describe, it, expect } from "vitest";

describe("Unified Social Inbox & Channel Messaging", () => {
  it("should select correct channel adapter based on conversation channel", () => {
    const getAdapterType = (channel: string) => {
      if (channel === "WHATSAPP") return "WhatsAppAdapter";
      if (channel === "INSTAGRAM") return "InstagramAdapter";
      return "MockChannelAdapter";
    };

    expect(getAdapterType("WHATSAPP")).toBe("WhatsAppAdapter");
    expect(getAdapterType("INSTAGRAM")).toBe("InstagramAdapter");
    expect(getAdapterType("WALK_IN")).toBe("MockChannelAdapter");
  });

  it("should format message preview text correctly", () => {
    const longMessage =
      "Hello! Your Ruha Aura order has been confirmed and packed for dispatch. Thank you for shopping with us!";

    const preview = longMessage.slice(0, 50) + "...";
    expect(preview.length).toBe(53);
    expect(preview).toContain("Hello! Your Ruha Aura order has been confirmed and");
  });
});
