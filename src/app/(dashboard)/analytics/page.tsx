import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getVisitorAnalyticsOverview } from "@/services/analytics.service";
import { VisitorAnalyticsDashboard } from "@/components/analytics/VisitorAnalyticsDashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Visitor Analytics & SEO | Toyque",
};

interface AnalyticsPageProps {
  searchParams: Promise<{ range?: string }>;
}

export default async function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "CUSTOMER") {
    redirect("/account");
  }

  const params = await searchParams;
  const data = await getVisitorAnalyticsOverview(params.range);

  return <VisitorAnalyticsDashboard data={data} />;
}
