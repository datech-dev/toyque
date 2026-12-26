import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { getCouponAnalytics } from "@/services/coupon-management.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const fromStr = searchParams.get("from");
    const toStr = searchParams.get("to");
    const couponId = searchParams.get("couponId") || undefined;
    const format = searchParams.get("format");

    const analytics = await getCouponAnalytics({
      from: fromStr ? new Date(fromStr) : undefined,
      to: toStr ? new Date(toStr) : undefined,
      couponId,
    });

    if (format === "csv") {
      const headers = [
        "Code",
        "Name",
        "Usage",
        "Unique Customers",
        "Discount Given (INR)",
        "Gross Value (INR)",
        "Net Revenue (INR)",
        "AOV (INR)",
      ];
      const rows = analytics.popularCoupons.map((c) => [
        c.code,
        `"${c.name.replace(/"/g, '""')}"`,
        c.usage,
        c.uniqueCustomers,
        c.discountGiven.toFixed(2),
        c.grossValue.toFixed(2),
        c.netRevenue.toFixed(2),
        c.averageOrderValue.toFixed(2),
      ]);
      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="toyque-coupon-analytics.csv"',
        },
      });
    }

    return NextResponse.json(successResponse(analytics));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
