import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAdminCouponById } from "@/services/coupon-management.service";
import { CouponFormBuilder } from "@/components/marketing/CouponFormBuilder";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditCouponPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const [coupon, categories, products] = await Promise.all([
    getAdminCouponById(id),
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

  const redemptions = (coupon as any).redemptions ?? [];

  return (
    <div className="space-y-6">
      <CouponFormBuilder
        mode="edit"
        couponId={id}
        initialData={coupon}
        categories={categories}
        products={products}
      />

      {/* Redemption History */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6">
        <h2 className="text-sm font-bold text-[#202321] mb-3">
          Recent Redemptions ({redemptions.length})
        </h2>
        {redemptions.length === 0 ? (
          <p className="text-xs text-slate-500">No redemptions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF8F5] text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="px-3 py-2">Order</th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Discount</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4DC]">
                {redemptions.map((r: any) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-mono">{r.order?.orderNumber}</td>
                    <td className="px-3 py-2">{r.customer?.fullName}</td>
                    <td className="px-3 py-2 font-semibold">{formatCurrency(Number(r.discountAmount))}</td>
                    <td className="px-3 py-2">{r.status}</td>
                    <td className="px-3 py-2">{new Date(r.createdAt).toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
