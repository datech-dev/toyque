import { prisma } from "@/lib/prisma";
import {
  ChannelType,
  ConversationStatus,
  MessageDirection,
  MessageStatus,
  OrderChannel,
  Prisma,
} from "@prisma/client";
import { whatsAppAdapter } from "@/lib/messaging/whatsapp";
import { instagramAdapter } from "@/lib/messaging/instagram";
import { IncomingMessagePayload } from "@/lib/messaging/types";
import { createOrder } from "./order.service";
import { logAudit } from "./audit.service";
import { ValidationError, NotFoundError } from "@/lib/errors";

export interface ConversationFilterInput {
  channel?: ChannelType;
  status?: ConversationStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

/**
 * 1. Get filtered list of conversations for Ruha Aura Inbox
 */
export async function getConversations(input: ConversationFilterInput = {}) {
  const { channel, status, search, page = 1, pageSize = 30 } = input;

  const where: Prisma.ConversationWhereInput = {
    isArchived: false,
    ...(channel ? { channel } : {}),
    ...(status ? { status } : {}),
  };

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { subject: { contains: term, mode: "insensitive" } },
      { senderName: { contains: term, mode: "insensitive" } },
      { senderIdentifier: { contains: term, mode: "insensitive" } },
      { lastMessagePreview: { contains: term, mode: "insensitive" } },
      { customer: { fullName: { contains: term, mode: "insensitive" } } },
      { customer: { phone: { contains: term, mode: "insensitive" } } },
      { customer: { whatsappNumber: { contains: term, mode: "insensitive" } } },
      { customer: { instagramUsername: { contains: term, mode: "insensitive" } } },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.conversation.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { lastMessageAt: "desc" },
      include: {
        customer: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            whatsappNumber: true,
            instagramUsername: true,
          },
        },
        _count: {
          select: { messages: true, orders: true },
        },
      },
    }),
    prisma.conversation.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/**
 * 2. Get full details of a single conversation
 */
export async function getConversationById(id: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      customer: {
        include: {
          addresses: {
            orderBy: { isDefault: "desc" },
          },
          orders: {
            take: 5,
            orderBy: { createdAt: "desc" },
            include: {
              items: {
                include: {
                  variant: {
                    include: {
                      product: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          attachments: true,
        },
      },
    },
  });

  if (!conversation) {
    throw new NotFoundError("Conversation thread not found");
  }

  return conversation;
}

/**
 * 3. Send outbound message with 24-hr Meta messaging window validation
 */
export async function sendMessage(params: {
  conversationId: string;
  content: string;
  mediaUrl?: string;
  actorId?: string;
  bypass24HrCheck?: boolean;
}) {
  const { conversationId, content, mediaUrl, actorId, bypass24HrCheck = false } = params;

  if (!content && !mediaUrl) {
    throw new ValidationError("Message content or attachment is required");
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      customer: true,
      messages: {
        where: { direction: MessageDirection.INBOUND },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!conversation) {
    throw new NotFoundError("Conversation not found");
  }

  // Meta 24-hour customer service window validation
  const lastInbound = conversation.messages[0];
  let isWindowExpired = false;
  if (lastInbound) {
    const elapsedMs = Date.now() - new Date(lastInbound.createdAt).getTime();
    if (elapsedMs > 24 * 60 * 60 * 1000) {
      isWindowExpired = true;
    }
  } else {
    // No inbound messages yet
    isWindowExpired = true;
  }

  if (isWindowExpired && !bypass24HrCheck) {
    throw new ValidationError(
      "The 24-hour Meta customer care window for this conversation has expired. Free-form text cannot be sent until the customer messages again, or an approved Meta business template is used."
    );
  }

  // Determine recipient identifier
  const recipient =
    conversation.channel === ChannelType.WHATSAPP
      ? conversation.customer?.whatsappNumber ||
        conversation.customer?.phone ||
        conversation.externalId ||
        ""
      : conversation.externalId ||
        conversation.customer?.instagramUsername ||
        "";

  if (!recipient) {
    throw new ValidationError("No recipient phone or Instagram ID found for this conversation");
  }

  // 1. Create DB Message record
  const message = await prisma.message.create({
    data: {
      conversationId,
      direction: MessageDirection.OUTBOUND,
      content,
      status: MessageStatus.SENT,
      senderName: actorId ? "Ruha Aura Concierge" : "System",
      senderIdentifier: "ruhaaura_official",
      attachments: mediaUrl
        ? {
            create: {
              type: "image",
              url: mediaUrl,
            },
          }
        : undefined,
    },
  });

  // 2. Dispatch via Meta Adapter
  let dispatchResult: { success: boolean; messageId?: string; error?: string } = { success: true };
  try {
    if (conversation.channel === ChannelType.WHATSAPP) {
      if (mediaUrl) {
        dispatchResult = await whatsAppAdapter.sendImageMessage(recipient, mediaUrl, content);
      } else {
        dispatchResult = await whatsAppAdapter.sendTextMessage(recipient, content);
      }
    } else if (conversation.channel === ChannelType.INSTAGRAM) {
      if (mediaUrl) {
        dispatchResult = await instagramAdapter.sendImageMessage(recipient, mediaUrl, content);
      } else {
        dispatchResult = await instagramAdapter.sendTextMessage(recipient, content);
      }
    }
  } catch (err: any) {
    console.warn(`[ConversationService] Meta dispatch warning for ${conversation.channel}:`, err);
  }

  // If Meta returned a message ID, update it
  if (dispatchResult.messageId) {
    await prisma.message.update({
      where: { id: message.id },
      data: { externalId: dispatchResult.messageId },
    });
  }

  // 3. Update Conversation status and preview
  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessageAt: new Date(),
      lastMessagePreview: content ? content.slice(0, 120) : "[Attachment]",
      status: ConversationStatus.WAITING_FOR_CUSTOMER,
    },
  });

  if (actorId) {
    await logAudit({
      userId: actorId,
      action: "message_sent",
      entityType: "conversation",
      entityId: conversationId,
      newValue: { preview: content.slice(0, 50), channel: conversation.channel },
    });
  }

  return message;
}

/**
 * 4. Update conversation status (e.g. Open, Resolved, Archived)
 */
export async function updateConversationStatus(
  conversationId: string,
  status: ConversationStatus,
  actorId?: string
) {
  const updated = await prisma.conversation.update({
    where: { id: conversationId },
    data: { status },
  });

  if (actorId) {
    await logAudit({
      userId: actorId,
      action: "conversation_status_change",
      entityType: "conversation",
      entityId: conversationId,
      newValue: { status },
    });
  }

  return updated;
}

/**
 * 5. Mark all messages in a conversation as read
 */
export async function markConversationAsRead(conversationId: string) {
  return await prisma.conversation.update({
    where: { id: conversationId },
    data: { unreadCount: 0 },
  });
}

/**
 * 6. Process incoming verified webhook messages from Meta WhatsApp & Instagram
 */
export async function processIncomingWebhookMessage(payload: IncomingMessagePayload) {
  const { channel, externalId, senderId, senderName, content, attachments, timestamp } = payload;
  const channelType = channel === "WHATSAPP" ? ChannelType.WHATSAPP : ChannelType.INSTAGRAM;

  // 1. Deduplicate by external Meta message ID
  if (externalId) {
    const existingMessage = await prisma.message.findUnique({
      where: { externalId },
    });
    if (existingMessage) {
      return { duplicate: true, messageId: existingMessage.id };
    }
  }

  // 2. Reliable Customer Identification
  let customer = null;
  if (channelType === ChannelType.WHATSAPP) {
    const cleanedPhone = senderId.replace(/[\s\+\-]/g, "");
    customer = await prisma.customer.findFirst({
      where: {
        OR: [
          { phone: cleanedPhone },
          { whatsappNumber: cleanedPhone },
          { phone: `+${cleanedPhone}` },
          { whatsappNumber: `+${cleanedPhone}` },
        ],
      },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          fullName: senderName || `WhatsApp Customer (${cleanedPhone.slice(-4)})`,
          phone: cleanedPhone,
          whatsappNumber: cleanedPhone,
          transactionalOptIn: true,
        },
      });
    }
  } else if (channelType === ChannelType.INSTAGRAM) {
    const igUsername = senderName || senderId;
    customer = await prisma.customer.findFirst({
      where: {
        OR: [
          { instagramUsername: igUsername },
          { instagramUsername: senderId },
        ],
      },
    });

    if (!customer) {
      // Create separate channel customer without merging on display names alone
      customer = await prisma.customer.create({
        data: {
          fullName: senderName ? `@${senderName}` : `IG User (${senderId.slice(0, 8)})`,
          phone: `ig_${senderId}`, // Synthetic unique identifier preserving separate contact records
          instagramUsername: senderName || senderId,
          transactionalOptIn: false,
        },
      });
    }
  }

  // 3. Find active conversation or create new thread
  let conversation = await prisma.conversation.findFirst({
    where: {
      customerId: customer?.id,
      channel: channelType,
      isArchived: false,
    },
    orderBy: { updatedAt: "desc" },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        customerId: customer?.id,
        channel: channelType,
        externalId: senderId,
        senderName: senderName || customer?.fullName,
        senderIdentifier: senderId,
        status: ConversationStatus.WAITING_FOR_STAFF,
        subject: customer?.fullName || `Inquiry via ${channel}`,
        lastMessageAt: timestamp || new Date(),
        lastMessagePreview: content ? content.slice(0, 120) : "[Attachment]",
        unreadCount: 1,
      },
    });
  } else {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: timestamp || new Date(),
        lastMessagePreview: content ? content.slice(0, 120) : "[Attachment]",
        status: ConversationStatus.WAITING_FOR_STAFF,
        unreadCount: { increment: 1 },
      },
    });
  }

  // 4. Save incoming Message into DB
  const createdMessage = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      direction: MessageDirection.INBOUND,
      content: content || null,
      externalId: externalId || undefined,
      status: MessageStatus.DELIVERED,
      senderName: senderName || customer?.fullName || "Customer",
      senderIdentifier: senderId,
      attachments: attachments && attachments.length > 0
        ? {
            create: attachments.map((att) => ({
              type: att.type,
              url: att.url || null,
              mimeType: att.mimeType || null,
              filename: att.filename || null,
              size: att.size || null,
            })),
          }
        : undefined,
    },
  });

  return { success: true, conversationId: conversation.id, messageId: createdMessage.id };
}

/**
 * 7. Create real sale order in Order Hub directly from a conversation
 */
export async function createOrderFromConversation(params: {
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
  actorId?: string;
}) {
  const {
    conversationId,
    customerId,
    items,
    shippingAddress,
    discountAmount = 0,
    shippingAmount = 0,
    isCod = false,
    actorId,
  } = params;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });

  if (!conversation) {
    throw new NotFoundError("Conversation not found");
  }

  const orderChannel =
    conversation.channel === ChannelType.WHATSAPP
      ? OrderChannel.WHATSAPP_CONCIERGE
      : OrderChannel.INSTAGRAM_MANUAL;

  // Use order.service.ts createOrder to reuse stock reservation, pricing, and sequence numbering
  const order = await createOrder({
    channel: orderChannel,
    conversationId,
    customerId,
    items,
    shippingAddress,
    discountAmount,
    shippingAmount,
    isCod,
  });

  // Post system notice in the conversation thread
  await prisma.message.create({
    data: {
      conversationId,
      direction: MessageDirection.OUTBOUND,
      content: `🛍️ Order #${order.orderNumber} created for ₹${order.totalAmount}. Status: ${order.status}. Linked to this conversation.`,
      status: MessageStatus.SENT,
      senderName: "Order Hub System",
      senderIdentifier: "system_order_bot",
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessageAt: new Date(),
      lastMessagePreview: `🛍️ Order #${order.orderNumber} created (₹${order.totalAmount})`,
    },
  });

  if (actorId) {
    await logAudit({
      userId: actorId,
      action: "order_created_from_conversation",
      entityType: "order",
      entityId: order.id,
      newValue: {
        orderNumber: order.orderNumber,
        conversationId,
        channel: orderChannel,
        total: order.totalAmount,
      },
    });
  }

  return order;
}

