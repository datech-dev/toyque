import { requireAdmin } from "@/lib/auth";
import { listCampaigns } from "@/services/coupon-management.service";
import { Megaphone } from "lucide-react";

export const dynamic = "force-dynamic";

const CAMPAIGN_TEMPLATES = [
  {
    type: "WELCOME",
    title: "Welcome Offer",
    desc: "Auto-assign a welcome coupon when a new customer registers (no message sent automatically).",
  },
  {
    type: "BIRTHDAY",
    title: "Child Birthday Month",
    desc: "Target consented My Little Ones profiles celebrating a birthday this month.",
  },
  {
    type: "REPEAT_PURCHASE",
    title: "Repeat Purchase",
    desc: "Reward customers after their first successful order with a next-order discount.",
  },
  {
    type: "WIN_BACK",
    title: "Win-Back (60 / 90 Days)",
    desc: "Re-engage customers who have not placed an order in 60 or 90 days.",
  },
  {
    type: "FESTIVAL",
    title: "Festival Campaigns",
    desc: "Pre-schedule Diwali, Pongal, Children's Day, and seasonal promotions.",
  },
  {
    type: "CART_RECOVERY",
    title: "Cart Recovery Foundation",
    desc: "Structured trigger definitions ready for future WhatsApp/Email/SMS integrations.",
  },
];

export default async function MarketingCampaignsPage() {
  await requireAdmin();
  const campaigns = await listCampaigns();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#202321] flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#B38B45]" />
          <span>Campaigns (Automation Foundation)</span>
        </h1>
        <p className="text-xs text-slate-500">
          Reusable campaign triggers &amp; coupon groupings ready for future consented messaging providers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CAMPAIGN_TEMPLATES.map((tpl) => {
          const count = campaigns.filter((c) => c.campaignType === tpl.type).length;
          return (
            <div key={tpl.type} className="bg-white rounded-2xl border border-[#EAE4DC] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F7F2E7] text-[#B38B45]">
                  {tpl.type.replace(/_/g, " ")}
                </span>
                <span className="text-[11px] font-mono text-slate-500">{count} saved</span>
              </div>
              <h2 className="text-sm font-bold text-[#202321]">{tpl.title}</h2>
              <p className="text-xs text-slate-500 leading-relaxed">{tpl.desc}</p>
            </div>
          );
        })}
      </div>

      {campaigns.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#202321]">Active &amp; Saved Campaigns</h2>
          <div className="divide-y divide-[#EAE4DC] text-xs">
            {campaigns.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#202321]">{c.name}</p>
                  <p className="text-slate-500">{c.description || c.campaignType}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#EAE4DC] font-semibold">
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
