import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://toyque.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/collections", "/product/", "/about", "/contact", "/track-order"],
        disallow: [
          "/dashboard",
          "/inbox",
          "/customers",
          "/products",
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
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

