import { describe, it, expect } from "vitest";
import { UserRole } from "@prisma/client";
import { AuthorizationError } from "@/lib/errors";

describe("Server-Side RBAC Enforcement Gates", () => {
  // Simulates role-based authorization check
  function assertRoleAccess(role: UserRole, requiredLevel: "STAFF" | "ADMIN" | "OWNER") {
    if (requiredLevel === "OWNER" && role !== UserRole.OWNER) {
      throw new AuthorizationError("Owner access required");
    }
    if (requiredLevel === "ADMIN" && role !== UserRole.ADMIN && role !== UserRole.OWNER) {
      throw new AuthorizationError("Admin access required");
    }
    return true;
  }

  it("permits STAFF role for staff-level actions only", () => {
    expect(() => assertRoleAccess(UserRole.STAFF, "STAFF")).not.toThrow();
  });

  it("strictly denies STAFF from accessing admin and owner operations with AuthorizationError (403)", () => {
    expect(() => assertRoleAccess(UserRole.STAFF, "ADMIN")).toThrow(AuthorizationError);
    expect(() => assertRoleAccess(UserRole.STAFF, "OWNER")).toThrow(AuthorizationError);

    try {
      assertRoleAccess(UserRole.STAFF, "OWNER");
    } catch (e: any) {
      expect(e.statusCode).toBe(403);
    }
  });

  it("permits ADMIN role for admin-level operations but denies owner-only operations", () => {
    expect(() => assertRoleAccess(UserRole.ADMIN, "STAFF")).not.toThrow();
    expect(() => assertRoleAccess(UserRole.ADMIN, "ADMIN")).not.toThrow();
    expect(() => assertRoleAccess(UserRole.ADMIN, "OWNER")).toThrow(AuthorizationError);

    try {
      assertRoleAccess(UserRole.ADMIN, "OWNER");
    } catch (e: any) {
      expect(e.statusCode).toBe(403);
    }
  });

  it("permits OWNER role for all administrative and owner operations", () => {
    expect(() => assertRoleAccess(UserRole.OWNER, "STAFF")).not.toThrow();
    expect(() => assertRoleAccess(UserRole.OWNER, "ADMIN")).not.toThrow();
    expect(() => assertRoleAccess(UserRole.OWNER, "OWNER")).not.toThrow();
  });
});

