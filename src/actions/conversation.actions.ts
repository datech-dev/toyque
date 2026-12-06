"use server";

import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import {
  getConversations,
  getConversationById,
  sendMessage,
  updateConversationStatus,
  markConversationAsRead,
  createOrderFromConversation,
} from "@/services/conversation.service";
import { searchVariantsForPos } from "@/services/barcode.service";
import { ConversationStatus, ChannelType, MessageDirection, MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS, hasPermission, PermissionCode } from "@/lib/permissions";
import { UserRole } from "@prisma/client";

export async function getConversationsAction(filters: {
  channel?: ChannelType;
  status?: ConversationStatus;
  search?: string;
  page?: number;
}) {
  try {
    const data = await getConversations(filters);
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to load conversations" };
  }
}

export async function getConversationDetailsAction(id: string) {
  try {
    const data = await getConversationById(id);
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to load conversation details" };
  }
}

export async function sendMessageAction(
  conversationId: string,
  content: string,
  mediaUrl?: string,
  bypass24HrCheck?: boolean
) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const message = await sendMessage({
      conversationId,
      content,
      mediaUrl,
      actorId: session.user.id,
      bypass24HrCheck,
    });
    revalidatePath("/inbox");
    return { success: true, message };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to send message" };
  }
}

export async function updateConversationStatusAction(
  conversationId: string,
  status: ConversationStatus
) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const conversation = await updateConversationStatus(conversationId, status, session.user.id);
    revalidatePath("/inbox");
    return { success: true, conversation };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to update status" };
  }
}

export async function markConversationAsReadAction(conversationId: string) {
  try {
    await markConversationAsRead(conversationId);
    revalidatePath("/inbox");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to mark as read" };
  }
}

export async function searchVariantsForOrderAction(query: string) {
  try {
    const variants = await searchVariantsForPos(query);
    return { success: true, variants };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to search variants" };
  }
}

export async function createOrderFromConversationAction(params: {
  conversationId: string;
  customerId: string;
  items: { variantId: string; quantity: number }[];
  shippingAddress: {
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
  };
  discountAmount?: number;
  shippingAmount?: number;
  isCod?: boolean;
}) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  const role = (session.user as { role?: UserRole })?.role || "STAFF";
  const perms = (session.user as { permissions?: PermissionCode[] })?.permissions;

  if (!hasPermission(role, PERMISSIONS.ORDERS_CREATE, perms)) {
    return { success: false, error: "Forbidden: You do not have permission to create orders" };
  }

  try {
    const order = await createOrderFromConversation({
      ...params,
      actorId: session.user.id,
    });
    revalidatePath("/inbox");
    revalidatePath("/orders");
    return { success: true, order };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to create order from conversation" };
  }
}


export async function syncInstagramConversationsAction() {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const { resolveInstagramCredentials, diagnoseMetaApiError } = await import("@/services/instagram.service");
    const creds = await resolveInstagramCredentials();

    if (!creds.token || (!creds.accountId && creds.tokenMode === "facebook_page")) {
      return { success: false, error: "Instagram account not configured in Settings → Integrations" };
    }

    const nodeId = creds.tokenMode === "instagram_login" ? "me" : creds.accountId;
    const url = `${creds.graphBase}/${nodeId}/conversations?fields=id,updated_time,participants,messages{id,message,created_time,from}&limit=20`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${creds.token}`,
      },
      cache: "no-store",
    });
    const data = await res.json();

    if (!res.ok || data.error || !Array.isArray(data.data)) {
      const diag = diagnoseMetaApiError(data, res.status);
      return { success: false, error: `${diag.message} ${diag.hint}` };
    }

    let syncedCount = 0;
    for (const thread of data.data) {
      const threadId = thread.id;
      const participants = thread.participants?.data || [];
      const customerParticipant = participants.find((p: any) => p.id !== creds.accountId) || participants[0];
      const username = customerParticipant?.username || "Instagram Customer";
      const externalUserId = customerParticipant?.id || threadId;

      let customer = await prisma.customer.findFirst({
        where: {
          OR: [
            { instagramUsername: username },
            { phone: `ig_${externalUserId}` }
          ]
        }
      });

      if (!customer) {
        customer = await prisma.customer.create({
          data: {
            fullName: username,
            instagramUsername: username,
            phone: `ig_${externalUserId}`,
            totalOrders: 0,
            lifetimeValue: 0,
          }
        });
      }

      const messages = thread.messages?.data || [];
      const sortedMessages = [...messages].reverse();
      const lastMsg = messages[0];
      const lastMessageText = lastMsg?.message || "Instagram DM Inquiry";
      const lastMessageDate = lastMsg?.created_time ? new Date(lastMsg.created_time) : new Date();

      const existingConv = await prisma.conversation.findFirst({
        where: { externalId: threadId }
      });

      if (!existingConv) {
        await prisma.conversation.create({
          data: {
            channel: ChannelType.INSTAGRAM,
            externalId: threadId,
            senderName: username,
            senderIdentifier: username,
            subject: `Instagram DM with @${username}`,
            status: ConversationStatus.OPEN,
            lastMessagePreview: lastMessageText.slice(0, 120),
            lastMessageAt: lastMessageDate,
            customerId: customer.id,
            unreadCount: 0,
            messages: {
              create: sortedMessages.map((m: any) => {
                const isFromToyque = m.from?.id === creds.accountId || m.from?.username === "toyque.store";
                return {
                  direction: isFromToyque ? MessageDirection.OUTBOUND : MessageDirection.INBOUND,
                  content: m.message || "[Media Attachment]",
                  externalId: m.id,
                  status: MessageStatus.DELIVERED,
                  createdAt: m.created_time ? new Date(m.created_time) : new Date(),
                };
              })
            }
          }
        });
        syncedCount++;
      }
    }

    revalidatePath("/inbox");
    return { success: true, syncedCount };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to sync Instagram conversations" };
  }
}
