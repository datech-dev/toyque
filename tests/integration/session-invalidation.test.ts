import { describe, it, expect } from "vitest";

describe("Per-Request Session Invalidation & token_version", () => {
  interface SimulatedDbUser {
    id: string;
    isActive: boolean;
    tokenVersion: number;
  }

  interface SimulatedJwtToken {
    id: string;
    tokenVersion: number;
  }

  function validateSession(dbUser: SimulatedDbUser | null, token: SimulatedJwtToken | null) {
    if (!token || !dbUser) return null;
    if (!dbUser.isActive) return null;
    if (dbUser.tokenVersion !== token.tokenVersion) return null;
    return dbUser;
  }

  it("validates session successfully when token_version matches and user is active", () => {
    const dbUser: SimulatedDbUser = { id: "u1", isActive: true, tokenVersion: 1 };
    const token: SimulatedJwtToken = { id: "u1", tokenVersion: 1 };

    const result = validateSession(dbUser, token);
    expect(result).not.toBeNull();
    expect(result?.id).toBe("u1");
  });

  it("invalidates session immediately when token_version is incremented on the database", () => {
    // Password reset or admin revocation increments tokenVersion to 2
    const dbUser: SimulatedDbUser = { id: "u1", isActive: true, tokenVersion: 2 };
    // Old JWT token carries tokenVersion 1
    const token: SimulatedJwtToken = { id: "u1", tokenVersion: 1 };

    const result = validateSession(dbUser, token);
    expect(result).toBeNull(); // Must be revoked (HTTP 401)
  });

  it("invalidates session immediately when user account is deactivated (is_active = false)", () => {
    const dbUser: SimulatedDbUser = { id: "u1", isActive: false, tokenVersion: 1 };
    const token: SimulatedJwtToken = { id: "u1", tokenVersion: 1 };

    const result = validateSession(dbUser, token);
    expect(result).toBeNull();
  });
});

