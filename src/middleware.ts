import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  // Protect internal routes while allowing static assets, images, and public webhooks
  matcher: [
    "/((?!api/auth|api/webhooks|_next/static|_next/image|favicon.ico|fonts|images|assets|products/catalog|.*\\.(?:png|jpg|jpeg|webp|gif|svg|ico)$).*)"
  ],
};
