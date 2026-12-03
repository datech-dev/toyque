import { describe, it, expect } from "vitest";
import { validateEmailWithMx, MxResolver } from "@/lib/email-validation";

describe("Email Syntax & DNS MX Record Validation", () => {
  it("rejects malformed email syntax before DNS lookup", async () => {
    let called = false;
    const mockResolver: MxResolver = async () => {
      called = true;
      return [{ exchange: "mx.gmail.com", priority: 5 }];
    };

    const res = await validateEmailWithMx("not-an-email", mockResolver);
    expect(res.valid).toBe(false);
    expect(called).toBe(false);
  });

  it("rejects domains with ENOTFOUND / ENODATA or null MX exchange", async () => {
    const noMxResolver: MxResolver = async () => {
      throw Object.assign(new Error("queryMx ENODATA"), { code: "ENODATA" });
    };
    const res1 = await validateEmailWithMx("admin@ruhaaura.com", noMxResolver);
    expect(res1.valid).toBe(false);
    expect(res1.error).toContain("no valid MX records");

    const nullMxResolver: MxResolver = async () => [{ exchange: ".", priority: 0 }];
    const res2 = await validateEmailWithMx("user@nullmx.example", nullMxResolver);
    expect(res2.valid).toBe(false);
  });

  it("accepts domains with valid MX records and normalizes email", async () => {
    const validResolver: MxResolver = async () => [
      { exchange: "gmail-smtp-in.l.google.com", priority: 5 },
    ];
    const res = await validateEmailWithMx("  RuhaAura.Store@Gmail.com ", validResolver);
    expect(res.valid).toBe(true);
    expect(res.normalizedEmail).toBe("ruhaaura.store@gmail.com");
  });
});

