import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listAdminCoupons } from "@/services/coupon-management.service";
import { Plus, Sparkles } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MarketingPromotionsPage() {
  await requireAdmin();
  const [autoData, targetedData] = await Promise.all([
    listAdminCoupons({ promotionType: "AUTOMATIC" }),
    listAdminCoupons({ promotionType: "TARGETED" }),
  ]);

  const sections = [
    {
      title: "Automatic Promotions",
      subtitle: "Applied automatically at cart and checkout when conditions match — no code required.",
      items: autoData.coupons,
    },
    {
      title: "Targeted Promotions",
      subtitle: "Visible only to eligible customer segments, VIP buyers, or consented child-profile cohorts.",
      items: targetedData.coupons,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#202321] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#B38B45]" />
            <span>Promotions</span>
          </h1>
          <p className="text-xs text-slate-500">
            Manage automatic cart discounts and customer-targeted offers.
          </p>
        </div>
        <Link
          href="/marketing/coupons/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#202321] text-white text-xs font-bold hover:bg-black"
        >
          <Plus className="w-4 h-4" />
          New Promotion
        </Link>
      </div>

      {sections.map((section) => (
        <div key={section.title} className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#202321]">{section.title}</h2>
            <p className="text-xs text-slate-500">{section.subtitle}</p>
          </div>
          {section.items.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4">
              None configured yet. Create a new coupon and set Promotion Type to {section.title.split(" ")[0].toUpperCase()}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {section.items.map((p: any) => (
                <Link
                  key={p.id}
                  href={`/marketing/coupons/${p.id}`}
                  className="p-4 rounded-xl border border-[#EAE4DC] hover:border-[#B38B45] transition-colors bg-[#FAF8F5]/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#202321]">{p.code}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#EAE4DC]">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#202321] mt-2">{p.name}</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {p.discountType === "PERCENTAGE"
                      ? `${p.discountValue}% off`
                      : formatCurrency(p.discountValue)}{" "}
                    · Priority {p.priority}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
