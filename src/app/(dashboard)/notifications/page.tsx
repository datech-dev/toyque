import { prisma } from "@/lib/prisma";
import { Bell, CheckCircle2, AlertCircle, MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "WhatsApp & Outbox Notifications | Ruha Aura",
};

export default async function NotificationsPage() {
  const logs = await prisma.whatsappMessageLog.findMany({
    take: 30,
    orderBy: { createdAt: "desc" },
    include: {
      order: {
        select: { orderNumber: true },
      },
    },
  }).catch(() => []);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-heading text-foreground flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-emerald-600" />
          WhatsApp Message Logs &amp; Notifications
        </h1>
        <p className="text-sm text-muted-foreground">
          Real-time delivery status of automated order confirmations, dispatch tracking, and VIP community invites.
        </p>
      </div>

      <div className="bg-card text-card-foreground rounded-xl border border-border/60 shadow-sm overflow-hidden divide-y divide-border/60">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No outbound WhatsApp messages dispatched yet.
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="p-4 hover:bg-muted/30 transition-colors flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-foreground">
                    Template: {log.templateName}
                    {log.order && ` (Order: ${log.order.orderNumber})`}
                  </p>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Recipient: <span className="font-mono text-foreground">{log.recipientPhone}</span>
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      log.status === "DELIVERED" || log.status === "SENT"
                        ? "bg-emerald-500/10 text-emerald-600"
                        : log.status === "FAILED"
                        ? "bg-red-500/10 text-red-600"
                        : "bg-amber-500/10 text-amber-600"
                    }`}
                  >
                    {log.status}
                  </span>
                  {log.externalMessageId && (
                    <span className="text-[10px] font-mono text-muted-foreground">
                      WAMID: {log.externalMessageId}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
