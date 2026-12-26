import { requireAdmin } from "@/lib/auth";
import { listAdminCoupons } from "@/services/coupon-management.service";
import { CouponsDashboardClient } from "@/components/marketing/CouponsDashboardClient";

export const dynamic = "force-dynamic";

export default async function MarketingCouponsPage() {
  await requireAdmin();
  const data = await listAdminCoupons();
  return (
    <CouponsDashboardClient
      initialSummary={data.summary}
      initialCoupons={data.coupons}
    />
  );
}
