import { auth } from "@/lib/auth";
import { PERMISSIONS, hasPermission } from "@/lib/permissions";
import { UserRole } from "@prisma/client";
import { getConversations, getConversationById } from "@/services/conversation.service";
import { UnifiedInboxContainer } from "@/components/inbox/unified-inbox-container";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const session = await auth();
  const userRole = (session?.user as { role?: UserRole })?.role || "STAFF";
  const canCreateOrder = hasPermission(userRole, PERMISSIONS.ORDERS_CREATE);

  // 1. Fetch conversations
  const { items: rawConversations } = await getConversations({
    pageSize: 50,
  });

  // 2. Load details of first conversation if available
  let rawFirstConversationDetails = null;
  if (rawConversations.length > 0) {
    rawFirstConversationDetails = await getConversationById(rawConversations[0].id);
  }

  // Serialize to plain JSON to prevent Next.js Client Component Decimal serialization warnings
  const conversations = JSON.parse(JSON.stringify(rawConversations));
  const firstConversationDetails = rawFirstConversationDetails
    ? JSON.parse(JSON.stringify(rawFirstConversationDetails))
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202321] tracking-tight">
            Conversational Commerce & Unified Inbox
          </h1>
          <p className="text-xs sm:text-sm text-[#777] mt-0.5">
            Manage WhatsApp Business and Instagram Professional customer threads, answer inquiries, and convert conversations into confirmed orders.
          </p>
        </div>
      </div>

      <UnifiedInboxContainer
        initialConversations={conversations}
        initialSelectedId={conversations[0]?.id || null}
        initialDetails={firstConversationDetails}
        canCreateOrder={canCreateOrder}
      />
    </div>
  );
}
