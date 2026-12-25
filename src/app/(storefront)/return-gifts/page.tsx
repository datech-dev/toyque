import {
  getBulkCatalog,
  getBulkWhatsAppNumber,
} from "@/services/bulk-buyer.service";
import { BulkCatalogClient } from "@/components/storefront/BulkCatalogClient";
import { getCurrentUser } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Birthday Return Gifts Wholesale (MOQ 25+) India",
  description:
    "Curated kids' birthday and party return gifts at wholesale pricing with MOQ 25 pieces. Request a quick WhatsApp quote with pan-India delivery.",
  path: "/return-gifts",
  keywords: [
    "birthday return gifts for kids India",
    "bulk return gifts wholesale",
    "party return gifts MOQ 25",
    "affordable kids return gifts",
    "Toyque return gifts",
  ],
});

export default async function ReturnGiftsPage() {
  const [user, { products, categories }, whatsappNumber] = await Promise.all([
    getCurrentUser(),
    getBulkCatalog(),
    getBulkWhatsAppNumber(),
  ]);

  return (
    <BulkCatalogClient
      products={products}
      categories={categories}
      whatsappNumber={whatsappNumber}
      customerName={user?.name ?? null}
    />
  );
}
