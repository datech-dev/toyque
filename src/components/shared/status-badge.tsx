import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  type?: "order" | "payment" | "channel";
  className?: string;
}

const STATUS_COLOR_MAP: Record<string, string> = {
  // Order statuses
  PENDING_PAYMENT: "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-200",
  PACKED: "bg-purple-50 text-purple-800 border-purple-300 dark:bg-purple-950 dark:text-purple-200",
  DISPATCHED: "bg-indigo-50 text-indigo-800 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-200",
  DELIVERED: "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 font-medium",
  RETURN_PENDING: "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-200",
  RETURNED: "bg-stone-100 text-stone-700 border-stone-300 dark:bg-stone-800 dark:text-stone-300",
  CANCELLED: "bg-red-50 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-200",

  // Payment statuses
  PENDING: "bg-yellow-50 text-yellow-800 border-yellow-300 dark:bg-yellow-950 dark:text-yellow-200",
  AUTHORIZED: "bg-cyan-50 text-cyan-800 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-200",
  PAID: "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 font-semibold",
  PARTIALLY_REFUNDED: "bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950 dark:text-orange-200",
  REFUNDED: "bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-300",
  FAILED: "bg-red-50 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-200",
  UNPAID_COD: "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-100",

  // Sales Channels
  WEBSITE_DIRECT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  AMAZON_INDIA: "bg-amber-50 text-amber-700 border-amber-200",
  MEESHO: "bg-pink-50 text-pink-700 border-pink-200",
  WHATSAPP_CONCIERGE: "bg-green-50 text-green-700 border-green-200",
  INSTAGRAM_MANUAL: "bg-purple-50 text-purple-700 border-purple-200",
  POS_STORE: "bg-blue-50 text-blue-700 border-blue-200",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const formattedLabel = status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const colorClass =
    STATUS_COLOR_MAP[status] ||
    "bg-stone-50 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300";

  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium px-2 py-0.5 whitespace-nowrap", colorClass, className)}
    >
      {formattedLabel}
    </Badge>
  );
}
