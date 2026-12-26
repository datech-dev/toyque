import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CouponFormBuilder } from "@/components/marketing/CouponFormBuilder";

export const dynamic = "force-dynamic";

export default async function NewCouponPage() {
  await requireAdmin();
  const [categories, products] = await Promise.all([
    prisma.productCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.product.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true },
    }),
  ]);

  return (
    <CouponFormBuilder
      mode="create"
      categories={categories}
      products={products}
    />
  );
}
