import { describe, it, expect, vi, beforeEach } from "vitest";
import { UserRole } from "@prisma/client";

const mockUserFindUnique = vi.fn();
const mockCustomerFindFirst = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
    customer: {
      findFirst: (...args: unknown[]) => mockCustomerFindFirst(...args),
    },
  },
}));

import { checkBulkBuyerAccess } from "@/services/bulk-buyer.service";

describe("checkBulkBuyerAccess", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("denies unauthenticated users", async () => {
    const result = await checkBulkBuyerAccess(null);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("unauthenticated");
    expect(mockUserFindUnique).not.toHaveBeenCalled();
  });

  it("denies inactive users", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u1",
      name: "Inactive User",
      email: "inactive@example.com",
      phone: "9876543210",
      role: UserRole.CUSTOMER,
      isActive: false,
    });

    const result = await checkBulkBuyerAccess("u1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("inactive");
  });

  it("denies regular customers who are not approved bulk buyers", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u2",
      name: "Regular Customer",
      email: "regular@example.com",
      phone: "9876543210",
      role: UserRole.CUSTOMER,
      isActive: true,
    });
    mockCustomerFindFirst.mockResolvedValue({
      id: "c1",
      fullName: "Regular Customer",
      isBulkBuyer: false,
      isActive: true,
    });

    const result = await checkBulkBuyerAccess("u2");
    expect(result.allowed).toBe(false);
    expect(result.isBulkBuyer).toBe(false);
    expect(result.isStaff).toBe(false);
    expect(result.reason).toBe("not_approved");
  });

  it("allows approved bulk buyer customers", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u3",
      name: "Return Gifts Co",
      email: "buyer@returngifts.in",
      phone: "9123456789",
      role: UserRole.CUSTOMER,
      isActive: true,
    });
    mockCustomerFindFirst.mockResolvedValue({
      id: "c2",
      fullName: "Return Gifts Co",
      isBulkBuyer: true,
      isActive: true,
    });

    const result = await checkBulkBuyerAccess("u3");
    expect(result.allowed).toBe(true);
    expect(result.isBulkBuyer).toBe(true);
    expect(result.isStaff).toBe(false);
    expect(result.customerId).toBe("c2");
    expect(result.reason).toBe("ok");
  });

  it("allows staff roles to preview the bulk portal", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u4",
      name: "Store Owner",
      email: "owner@toyque.in",
      phone: null,
      role: UserRole.OWNER,
      isActive: true,
    });
    mockCustomerFindFirst.mockResolvedValue(null);

    const result = await checkBulkBuyerAccess("u4");
    expect(result.allowed).toBe(true);
    expect(result.isStaff).toBe(true);
    expect(result.isBulkBuyer).toBe(false);
    expect(result.reason).toBe("ok");
  });

  it("denies inactive customer profiles even if isBulkBuyer is true", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u5",
      name: "Suspended Buyer",
      email: "suspended@returngifts.in",
      phone: "9123456789",
      role: UserRole.CUSTOMER,
      isActive: true,
    });
    mockCustomerFindFirst.mockResolvedValue({
      id: "c3",
      fullName: "Suspended Buyer",
      isBulkBuyer: true,
      isActive: false,
    });

    const result = await checkBulkBuyerAccess("u5");
    expect(result.allowed).toBe(false);
    expect(result.isBulkBuyer).toBe(false);
    expect(result.reason).toBe("not_approved");
  });
});
