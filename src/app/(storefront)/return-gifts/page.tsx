import {
  getBulkCatalog,
  getBulkWhatsAppNumber,
} from "@/services/bulk-buyer.service";
import { BulkCatalogClient } from "@/components/storefront/BulkCatalogClient";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Return Gifts (MOQ 25+)",
  description:
    "Curated birthday and party return gifts at wholesale pricing with a minimum order quantity of 25 pieces. Request a quick quote on WhatsApp.",
};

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
