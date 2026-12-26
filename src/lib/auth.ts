import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/lib/auth.config";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";
import { UserRole } from "@prisma/client";
import { normalizeMobileNumber } from "@/lib/validations/customer-account";
import {
  checkPersistentRateLimit,
  resetPersistentRateLimit,
  RateLimits,
} from "@/lib/rate-limiter";

const loginSchema = z.object({
  email: z.string().trim().min(3),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  trustHost: true,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email or Mobile Number", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email: rawIdentifier, password } = parsed.data;
        const trimmed = rawIdentifier.trim();
        const isEmail = trimmed.includes("@");
        const normalizedPhone = !isEmail ? normalizeMobileNumber(trimmed) : "";
        const isValidPhone = !isEmail && /^[6-9]\d{9}$/.test(normalizedPhone);

        if (!isEmail && !isValidPhone) return null;

        const normalizedIdentifier = isEmail
          ? trimmed.toLowerCase()
          : normalizedPhone;
        const rateKey = `login:${normalizedIdentifier}`;

        const rate = await checkPersistentRateLimit(
          rateKey,
          RateLimits.STAFF_LOGIN.limit,
          RateLimits.STAFF_LOGIN.windowSeconds
        );
        if (!rate.allowed) {
          return null;
        }

        const user = isEmail
          ? await prisma.user.findUnique({
              where: { email: normalizedIdentifier },
              select: {
                id: true,
                email: true,
                name: true,
                hashedPassword: true,
                role: true,
                isActive: true,
                tokenVersion: true,
              },
            })
          : await prisma.user.findFirst({
              where: { phone: normalizedPhone },
              select: {
                id: true,
                email: true,
                name: true,
                hashedPassword: true,
                role: true,
                isActive: true,
                tokenVersion: true,
              },
            });

        if (!user || !user.isActive) return null;

        const isValidPassword = await bcrypt.compare(
          password,
          user.hashedPassword
        );

        if (!isValidPassword) return null;

        await resetPersistentRateLimit(rateKey);

        // Update last login timestamp asynchronously
        prisma.user
          .update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          })
          .catch(console.error);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          tokenVersion: user.tokenVersion,
        };
      },
    }),
  ],
});

/**
 * Get the current authenticated user with mandatory per-request
 * database validation of `is_active` and `token_version`.
 *
 * If account is deactivated or token_version incremented (password reset/revocation),
 * returns null immediately.
 */
export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    if (!dbUser || !dbUser.isActive) {
      return null;
    }

    // Per-request token_version invalidation check
    const sessionTokenVersion = (session.user as { tokenVersion?: number }).tokenVersion ?? 1;
    if (dbUser.tokenVersion !== sessionTokenVersion) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role as UserRole,
      tokenVersion: dbUser.tokenVersion,
    };
  } catch (err) {
    console.error("Failed to validate user session against database:", err);
    return null;
  }
}

/**
 * Require valid authenticated user. Throws 401 AuthenticationError if not logged in
 * or if session has been revoked.
 */
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthenticationError("Authentication required or session revoked");
  }
  return user;
}

/**
 * Require STAFF, ADMIN, or OWNER role.
 * Throws 403 AuthorizationError for CUSTOMER or any non-staff role.
 */
export async function requireStaff() {
  const user = await requireAuth();
  if (
    user.role !== UserRole.OWNER &&
    user.role !== UserRole.ADMIN &&
    user.role !== UserRole.STAFF
  ) {
    throw new AuthorizationError("Staff privileges required to access internal operations");
  }
  return user;
}

/**
 * Require ADMIN or OWNER role.
 * Throws 403 AuthorizationError for STAFF.
 */
export async function requireAdmin() {
  const user = await requireAuth();
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER) {
    throw new AuthorizationError("Administrative privileges required");
  }
  return user;
}

/**
 * Require OWNER role.
 * Throws 403 AuthorizationError for STAFF and ADMIN.
 */
export async function requireOwner() {
  const user = await requireAuth();
  if (user.role !== UserRole.OWNER) {
    throw new AuthorizationError("Owner access required for this sensitive action");
  }
  return user;
}
