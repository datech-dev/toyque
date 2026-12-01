import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Users, Sparkles, MessageSquare, IndianRupee } from "lucide-react";

interface CustomerStatsProps {
  stats: {
    totalClients: number;
    vipClients: number;
    transactionalOptInCount: number;
    totalRevenue: number;
  };
}

export function CustomerStatsCards({ stats }: CustomerStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="border-border/70 shadow-sm bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Total Customers
          </CardTitle>
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Users className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-heading text-foreground">
            {stats.totalClients}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Registered customer accounts
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-sm bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            VIP Community
          </CardTitle>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600">
            <Sparkles className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-heading text-amber-700 dark:text-amber-300">
            {stats.vipClients}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            VIP community members
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-sm bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            WhatsApp Opt-In
          </CardTitle>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <MessageSquare className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-heading text-emerald-600">
            {stats.transactionalOptInCount}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Consented to WhatsApp updates
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-sm bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Cumulative Spend
          </CardTitle>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <IndianRupee className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-heading text-foreground">
            {formatCurrency(stats.totalRevenue)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Total realized customer value
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
