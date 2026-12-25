import { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_CONFIG.url;

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/shop",
          "/collections",
          "/gift-finder",
          "/return-gifts",
          "/product/",
          "/about",
          "/contact",
          "/track-order",
          "/shipping-policy",
          "/returns-refunds",
          "/privacy-policy",
          "/terms",
        ],
        disallow: [
          "/dashboard",
          "/analytics",
          "/inbox",
          "/customers",
          "/products",
          "/bulk-catalog",
          "/orders",
          "/scan-to-pack",
          "/pos",
          "/returns",
          "/payments",
          "/inventory",
          "/barcode-labels",
          "/reports",
          "/staff",
          "/settings",
          "/notifications",
          "/admin",
          "/account",
          "/cart",
          "/checkout",
          "/order-confirmation",
          "/order-invoice",
          "/login",
          "/register",
          "/api/",
          "/*?*sort=",
          "/*?*minPrice=",
          "/*?*maxPrice=",
          "/*?*page=",
          "/*?*inStock=",
          "/*?*q=",
          "/*?*search=",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
