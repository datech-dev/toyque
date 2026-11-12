import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://aazhistore.zetalink.cloud";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/collections", "/product/", "/about", "/contact", "/track-order"],
        disallow: [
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
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

