import type { NextAuthConfig } from "next-auth";

/**
 * Auth.js configuration — edge-compatible.
 * This file does NOT import Prisma (not edge-safe).
 */

export const authConfig: NextAuthConfig = {
  trustHost: true,
  providers: [],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const pathname = nextUrl.pathname;
      const isAuthPage = pathname.startsWith("/login");

      if (isAuthPage) {
        if (isLoggedIn) return Response.redirect(new URL("/dashboard", nextUrl));
        return true;
      }

      // Explicit list of internal boutique operations routes that require staff login
      const internalRoutePrefixes = [
        "/dashboard",
        "/inbox",
        "/customers",
        "/leads",
        "/products",
        "/orders",
        "/production",
        "/quotations",
        "/measurements",
        "/payments",
        "/inventory",
        "/deliveries",
        "/reports",
        "/staff",
        "/settings",
        "/admin",
      ];

      const isInternalRoute = internalRoutePrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      );

      if (isInternalRoute) {
        if (pathname === "/admin") {
          return Response.redirect(new URL(isLoggedIn ? "/dashboard" : "/login", nextUrl));
        }
        if (!isLoggedIn) return false;
      }

      // Public storefront routes and customer shopping are accessible
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.branchId = (user as { branchId?: string }).branchId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { branchId?: string }).branchId = token.branchId as string;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
  },
};
