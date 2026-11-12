import type { NextAuthConfig } from "next-auth";

/**
 * Auth.js configuration — Edge-compatible.
 * Defines JWT strategy and route protection rules.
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

      // Explicit list of internal operations routes requiring staff login
      const internalRoutePrefixes = [
        "/dashboard",
        "/inbox",
        "/customers",
        "/products",
        "/orders",
        "/inventory",
        "/scan-to-pack",
        "/returns",
        "/payments",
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
        token.tokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 1;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { tokenVersion?: number }).tokenVersion = token.tokenVersion as number;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
  },
};
