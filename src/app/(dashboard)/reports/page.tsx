import { calculateRealizedProfit, calculateProjectedMargin } from "@/services/profitability.service";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { TrendingUp, CreditCard, ShoppingBag, Truck, Percent, IndianRupee, Layers } from "lucide-react";
import { OrderChannel } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Channel Profitability & Financial Reports | Ruha Aura",
};

export default async function ReportsPage() {
  const [realized, projected, channelSummaries] = await Promise.all([
    calculateRealizedProfit(),
    calculateProjectedMargin(),
    Promise.all(
      Object.values(OrderChannel).map(async (channel) => ({
        channel,
        profit: await calculateRealizedProfit(undefined, undefined, channel),
      }))
    ),
  ]);

  const marginPercent =
    realized.realizedNetRevenue > 0
      ? ((realized.realizedContributionProfit / realized.realizedNetRevenue) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary" />
          Channel Profitability &amp; Financial Analytics
        </h1>
        <p className="text-sm text-muted-foreground">
          Fulfillment-grounded Realized Contribution Profit math and pre-dispatch Projected Pipeline Margin.
        </p>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase">
              Realized Net Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold font-heading text-foreground">
              {formatCurrency(realized.realizedNetRevenue)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              From {realized.orderCount} fulfilled orders
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase">
              Effective COGS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold font-mono text-muted-foreground">
              {formatCurrency(realized.effectiveCogs)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Dispatched COGS minus Restocked
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase">
              Realized Contribution Profit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold font-heading text-emerald-600">
              {formatCurrency(realized.realizedContributionProfit)}
            </p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">
              {marginPercent}% Contribution Margin
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase">
              Projected Pipeline Margin
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold font-heading text-foreground">
              {formatCurrency(projected.projectedMargin)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {projected.pipelineOrderCount} confirmed &amp; packed orders
            </p>
          </CardContent>
        </Card>
      </div>

      {/* P&L Breakdown Table */}
      <Card className="border border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span>Fulfillment-Grounded Profit &amp; Loss Statement</span>
            <span className="text-xs font-normal text-muted-foreground">
              Persists across returns &amp; post-dispatch cancellations
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-border/60">
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 font-medium text-foreground">Gross Sales (Line Items Total)</td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold">
                    {formatCurrency(realized.grossSales)}
                  </td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Less: Customer Discounts</td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-600">
                    -{formatCurrency(realized.discounts)}
                  </td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Plus: Customer Shipping Collected</td>
                  <td className="py-2.5 px-4 text-right font-mono">
                    +{formatCurrency(realized.shippingPaid)}
                  </td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Less: Customer Refunds Settled</td>
                  <td className="py-2.5 px-4 text-right font-mono text-red-600">
                    -{formatCurrency(realized.refundsIssued)}
                  </td>
                </tr>
                <tr className="bg-muted/30 font-bold">
                  <td className="py-2.5 px-4 text-foreground">Realized Net Revenue</td>
                  <td className="py-2.5 px-4 text-right font-mono text-foreground">
                    {formatCurrency(realized.realizedNetRevenue)}
                  </td>
                </tr>

                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 font-medium text-foreground pt-4">Direct Fulfillment Costs</td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold pt-4"></td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Effective COGS (Dispatched - Restocked)</td>
                  <td className="py-2.5 px-4 text-right font-mono text-muted-foreground">
                    -{formatCurrency(realized.effectiveCogs)}
                  </td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Packaging Expenses (Boxes, Bubble wrap, Tape)</td>
                  <td className="py-2.5 px-4 text-right font-mono text-muted-foreground">
                    -{formatCurrency(realized.packagingCosts)}
                  </td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Shipping Freight Costs (Courier Partner Fees)</td>
                  <td className="py-2.5 px-4 text-right font-mono text-muted-foreground">
                    -{formatCurrency(realized.shippingFreight)}
                  </td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="py-2.5 px-4 text-muted-foreground pl-8">Marketplace Commission Fees (Amazon / Meesho)</td>
                  <td className="py-2.5 px-4 text-right font-mono text-muted-foreground">
                    -{formatCurrency(realized.marketplaceFees)}
                  </td>
                </tr>

                <tr className="bg-emerald-500/10 font-bold border-t-2 border-emerald-500/40">
                  <td className="py-3 px-4 text-emerald-800 dark:text-emerald-200 text-sm">
                    Realized Contribution Profit
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-800 dark:text-emerald-200 text-sm">
                    {formatCurrency(realized.realizedContributionProfit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Channel Breakdown */}
      <Card className="border border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">
            Multi-Channel Performance Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground uppercase font-medium border-b border-border/60">
                <tr>
                  <th className="px-4 py-2.5">Sales Channel</th>
                  <th className="px-4 py-2.5 text-center">Fulfilled Orders</th>
                  <th className="px-4 py-2.5 text-right">Net Revenue</th>
                  <th className="px-4 py-2.5 text-right">Effective COGS</th>
                  <th className="px-4 py-2.5 text-right">Direct Expenses</th>
                  <th className="px-4 py-2.5 text-right">Contribution Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {channelSummaries.map(({ channel, profit }) => (
                  <tr key={channel} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      <StatusBadge status={channel} type="channel" />
                    </td>
                    <td className="px-4 py-3 text-center font-mono">
                      {profit.orderCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium">
                      {formatCurrency(profit.realizedNetRevenue)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                      {formatCurrency(profit.effectiveCogs)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                      {formatCurrency(profit.directExpenses)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">
                      {formatCurrency(profit.realizedContributionProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
