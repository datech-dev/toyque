import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UserRole } from "@prisma/client";
import {
  getAdminBulkProducts,
  getStoreProductsForCopy,
} from "@/services/bulk-buyer.service";
import { BulkCatalogAdmin } from "@/components/bulk/BulkCatalogAdmin";

export const dynamic = "force-dynamic";

export default async function BulkCatalogDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/bulk-catalog");
  }
  if (user.role !== UserRole.OWNER && user.role !== UserRole.ADMIN) {
    redirect("/dashboard");
  }

  const [items, storeProducts] = await Promise.all([
    getAdminBulkProducts(),
    getStoreProductsForCopy(),
  ]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <BulkCatalogAdmin initialItems={items} storeProducts={storeProducts} />
    </div>
  );
}
