import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  getConversations,
  getConversationById,
  sendMessage,
  processIncomingWebhookMessage,
  createOrderFromConversation,
} from "@/services/conversation.service";
import { ChannelType, ConversationStatus, MessageDirection } from "@prisma/client";

describe("Unified Inbox Integration Suite", () => {
  beforeEach(async () => {
    // Clear test conversations
    await prisma.messageAttachment.deleteMany();
    await prisma.message.deleteMany();
    await prisma.conversation.deleteMany();
  });

  it("enforces Meta 24-hour messaging window rule for standard outbound messages", async () => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const testPhone = `+919999${uniqueSuffix}`;

    const customer = await prisma.customer.create({
      data: {
        fullName: "Test Customer Window",
        phone: testPhone,
        whatsappNumber: testPhone,
      },
    });

    const twentyFiveHoursAgo = new Date(Date.now() - 25 * 60 * 60 * 1000);
    const conv = await prisma.conversation.create({
      data: {
        channel: ChannelType.WHATSAPP,
        senderIdentifier: testPhone,
        senderName: "Test Customer Window",
        customerId: customer.id,
        status: ConversationStatus.OPEN,
        messages: {
          create: [
            {
              direction: MessageDirection.INBOUND,
              content: "Hello from yesterday!",
              createdAt: twentyFiveHoursAgo,
            },
          ],
        },
      },
    });

    // 2. Attempting to send normal message outside 24h should be rejected
    await expect(
      sendMessage({
        conversationId: conv.id,
        content: "Hi! Can I still help you?",
        senderName: "Staff User",
      })
    ).rejects.toThrow(/24-hour Meta customer care window/i);

    // 3. Add an inbound message within 24h
    await prisma.message.create({
      data: {
        conversationId: conv.id,
        direction: MessageDirection.INBOUND,
        content: "Just checking in again!",
        createdAt: new Date(),
      },
    });

    // 4. Now sending should succeed
    const sentMsg = await sendMessage({
      conversationId: conv.id,
      content: "Namaste! Yes, we are available now.",
      senderName: "Staff User",
    });

    expect(sentMsg).toBeDefined();
    expect(sentMsg.content).toBe("Namaste! Yes, we are available now.");
    expect(sentMsg.direction).toBe(MessageDirection.OUTBOUND);

    // Clean up test records
    await prisma.message.deleteMany({ where: { conversationId: conv.id } });
    await prisma.conversation.delete({ where: { id: conv.id } });
    await prisma.customer.delete({ where: { id: customer.id } });
  });

  it("handles incoming webhook deduplication and customer matching correctly", async () => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const testPhone = `+919888${uniqueSuffix}`;
    const cleaned = `919888${uniqueSuffix}`;

    // WhatsApp incoming payload
    const payload = {
      channel: "WHATSAPP" as const,
      externalId: `wam_msg_${uniqueSuffix}`,
      senderId: testPhone,
      senderName: "Meera Nair",
      content: "Do you have velvet scrunchies?",
      timestamp: new Date(),
    };

    // 1. Process first time
    const result1 = await processIncomingWebhookMessage(payload);
    expect(result1.success).toBe(true);
    expect(result1.messageId).toBeDefined();

    // Verify customer was created with verified WhatsApp number
    const customer = await prisma.customer.findFirst({
      where: {
        OR: [{ phone: cleaned }, { phone: testPhone }, { whatsappNumber: cleaned }],
      },
    });
    expect(customer).not.toBeNull();
    expect(customer?.fullName).toBe("Meera Nair");

    // 2. Process exact same payload again (deduplication)
    const result2 = await processIncomingWebhookMessage(payload);
    expect(result2.duplicate).toBe(true);
    expect(result2.messageId).toBe(result1.messageId);

    // Only 1 message should exist in DB with that external ID
    const msgCount = await prisma.message.count({
      where: { externalId: `wam_msg_${uniqueSuffix}` },
    });
    expect(msgCount).toBe(1);

    // Clean up test records
    await prisma.message.deleteMany({ where: { externalId: `wam_msg_${uniqueSuffix}` } });
    await prisma.conversation.deleteMany({ where: { senderIdentifier: testPhone } });
    await prisma.customer.deleteMany({ where: { id: customer!.id } });
  });

  it("creates order from conversation and links inventory, sequence number & audit message", async () => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const testPhone = `+919777${uniqueSuffix}`;

    // 1. Setup category & product variant
    const category =
      (await prisma.productCategory.findFirst()) ||
      (await prisma.productCategory.create({
        data: {
          name: "Test Accessories",
          slug: `test-accessories-${uniqueSuffix}`,
        },
      }));

    const product = await prisma.product.create({
      data: {
        name: `Test Hair Bow ${uniqueSuffix}`,
        slug: `test-bow-${uniqueSuffix}`,
        categoryId: category.id,
        variants: {
          create: {
            sku: `BOW-${uniqueSuffix}`,
            variantName: "Standard",
            costPrice: 80,
            sellingPrice: 150,
            availableQuantity: 20,
            reservedQuantity: 0,
            allocatedQuantity: 0,
          },
        },
      },
      include: { variants: true },
    });
    const variant = product.variants[0];

    // 2. Setup customer with address and conversation
    const customer = await prisma.customer.create({
      data: {
        fullName: "Kavitha R",
        phone: testPhone,
        whatsappNumber: testPhone,
        addresses: {
          create: {
            recipientName: "Kavitha R",
            phone: testPhone,
            line1: "123 Gandhi Road",
            city: "Madurai",
            state: "Tamil Nadu",
            pincode: "625001",
            isDefault: true,
          },
        },
      },
    });

    const conv = await prisma.conversation.create({
      data: {
        channel: ChannelType.WHATSAPP,
        senderIdentifier: testPhone,
        senderName: "Kavitha R",
        customerId: customer.id,
        status: ConversationStatus.OPEN,
      },
    });

    // 3. Create order from conversation
    const order = await createOrderFromConversation({
      conversationId: conv.id,
      customerId: customer.id,
      items: [
        {
          variantId: variant.id,
          quantity: 2,
        },
      ],
      shippingAddress: {
        recipientName: "Kavitha R",
        phone: testPhone,
        line1: "123 Gandhi Road",
        city: "Madurai",
        state: "Tamil Nadu",
        pincode: "625001",
      },
      isCod: true,
    });

    expect(order).toBeDefined();
    expect(order.conversationId).toBe(conv.id);
    expect(order.channel).toBe("WHATSAPP_CONCIERGE");
    expect(Number(order.totalAmount)).toBe(300);

    // Check inventory reservation
    const updatedVariant = await prisma.productVariant.findUnique({
      where: { id: variant.id },
    });
    expect(updatedVariant?.allocatedQuantity).toBe(2);

    // Verify conversation has linked order and auto-posted order confirmation message
    const threadDetails = await getConversationById(conv.id);
    expect(threadDetails?.orders?.length).toBe(1);
    expect(threadDetails?.orders?.[0].orderNumber).toBe(order.orderNumber);

    const hasOrderNotice = threadDetails?.messages.some((m) =>
      m.content?.includes(order.orderNumber)
    );
    expect(hasOrderNotice).toBe(true);

    // Clean up test order, conversation, customer, variant, and product
    await prisma.payment.deleteMany({ where: { orderId: order.id } });
    await prisma.inventoryTransaction.deleteMany({ where: { variantId: variant.id } });
    await prisma.orderItem.deleteMany({ where: { orderId: order.id } });
    await prisma.order.delete({ where: { id: order.id } });
    await prisma.message.deleteMany({ where: { conversationId: conv.id } });
    await prisma.conversation.delete({ where: { id: conv.id } });
    await prisma.customerAddress.deleteMany({ where: { customerId: customer.id } });
    await prisma.customer.delete({ where: { id: customer.id } });
    await prisma.productVariant.delete({ where: { id: variant.id } });
    await prisma.product.delete({ where: { id: product.id } });
  });
});
