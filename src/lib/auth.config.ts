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
      const userRole = (auth?.user as { role?: string })?.role;
      const pathname = nextUrl.pathname;
      const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");

      if (isAuthPage) {
        if (isLoggedIn) {
          const callbackUrl = nextUrl.searchParams.get("callbackUrl");
          if (
            callbackUrl &&
            !callbackUrl.startsWith("/login") &&
            !callbackUrl.startsWith("/register")
          ) {
            return Response.redirect(new URL(callbackUrl, nextUrl));
          }
          const destination = userRole === "CUSTOMER" ? "/account" : "/dashboard";
          return Response.redirect(new URL(destination, nextUrl));
        }
        return true;
      }

      // Allow static assets, images, and public catalog files without authentication
      if (
        pathname.startsWith("/products/catalog") ||
        pathname.startsWith("/assets") ||
        pathname.startsWith("/images") ||
        /\.(webp|png|jpg|jpeg|gif|svg|ico)$/i.test(pathname)
      ) {
        return true;
      }

      // Explicit list of internal operations routes requiring staff login
      const internalRoutePrefixes = [
        "/dashboard",
        "/analytics",
        "/inbox",
        "/customers",
        "/products",
        "/bulk-catalog",
        "/orders",
        "/inventory",
        "/barcode-labels",
        "/scan-to-pack",
        "/returns",
        "/payments",
        "/reports",
        "/staff",
        "/settings",
        "/notifications",
        "/admin",
        "/pos",
      ];

      const isInternalRoute = internalRoutePrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      );

      if (isInternalRoute) {
        if (pathname === "/admin") {
          return Response.redirect(
            new URL(isLoggedIn ? (userRole === "CUSTOMER" ? "/#about" : "/dashboard") : "/login", nextUrl)
          );
        }
        if (!isLoggedIn) return false;
        // Strict boundary: Customer accounts must NEVER gain staff permissions or access internal operations
        if (userRole === "CUSTOMER") {
          return Response.redirect(new URL("/account", nextUrl));
        }
      }

      // Checkout requires customer authentication (guest browsing & cart remain public)
      if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
        if (!isLoggedIn) {
          const loginUrl = new URL("/login", nextUrl);
          loginUrl.searchParams.set("callbackUrl", `${pathname}${nextUrl.search}`);
          return Response.redirect(loginUrl);
        }
        return true;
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
