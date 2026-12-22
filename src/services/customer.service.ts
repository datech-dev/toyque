import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { CustomerCreateInput, CustomerUpdateInput, CustomerSearchInput } from "@/lib/validations/customer";
import { logAudit } from "./audit.service";

/**
 * Customer CRM Service for Toyque
 */

export async function getCustomers(query: Partial<CustomerSearchInput> = {}) {
  const { search, page = 1, pageSize = 20, sortBy = "createdAt", sortOrder = "desc" } = query;

  const where: Prisma.CustomerWhereInput = {};

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { fullName: { contains: term, mode: "insensitive" } },
      { phone: { contains: term } },
      { whatsappNumber: { contains: term } },
      { email: { contains: term, mode: "insensitive" } },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [customers, totalCount] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { [sortBy]: sortOrder },
      include: {
        addresses: {
          where: { isDefault: true },
          take: 1,
        },
        _count: {
          select: {
            orders: true,
          },
        },
      },
    }),
    prisma.customer.count({ where }),
  ]);

  return {
    customers,
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
  };
}

export async function getCustomerById(id: string) {
  return await prisma.customer.findUnique({
    where: { id },
    include: {
      addresses: {
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      },
      consentHistory: {
        orderBy: { createdAt: "desc" },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          orderNumber: true,
          channel: true,
          status: true,
          paymentStatus: true,
          amountDue: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          orders: true,
        },
      },
    },
  });
}

export async function createCustomer(data: CustomerCreateInput, actorId: string) {
  const { fullName, phone, email, whatsappNumber, transactionalOptIn, marketingOptIn, vipCommunityJoined, isBulkBuyer, addresses } = data;

  const existing = await prisma.customer.findUnique({
    where: { phone },
  });

  if (existing) {
    throw new Error(`Customer with phone ${phone} already exists`);
  }

  const customer = await prisma.customer.create({
    data: {
      fullName,
      phone,
      email: email || null,
      whatsappNumber: whatsappNumber || null,
      transactionalOptIn: !!transactionalOptIn,
      marketingOptIn: !!marketingOptIn,
      vipCommunityJoined: !!vipCommunityJoined,
      isBulkBuyer: !!isBulkBuyer,
      addresses: addresses && addresses.length > 0 ? {
        create: addresses.map((a, idx) => ({
          recipientName: a.recipientName,
          phone: a.phone,
          line1: a.line1,
          line2: a.line2 || null,
          city: a.city,
          state: a.state,
          pincode: a.pincode,
          isDefault: a.isDefault || idx === 0,
        })),
      } : undefined,
      consentHistory: {
        create: [
          {
            consentType: "TRANSACTIONAL_WHATSAPP",
            action: transactionalOptIn ? "GRANTED" : "REVOKED",
            source: "ADMIN_OVERRIDE",
          },
          {
            consentType: "MARKETING_WHATSAPP",
            action: marketingOptIn ? "GRANTED" : "REVOKED",
            source: "ADMIN_OVERRIDE",
          },
        ],
      },
    },
    include: {
      addresses: true,
    },
  });

  await logAudit({
    userId: actorId,
    action: "create",
    entityType: "customer",
    entityId: customer.id,
    newValue: { fullName, phone },
  });

  return customer;
}

export async function updateCustomer(id: string, data: CustomerUpdateInput, actorId: string) {
  const customer = await prisma.customer.update({
    where: { id },
    data: {
      fullName: data.fullName,
      email: data.email !== undefined ? data.email : undefined,
      whatsappNumber: data.whatsappNumber !== undefined ? data.whatsappNumber : undefined,
      transactionalOptIn: data.transactionalOptIn,
      marketingOptIn: data.marketingOptIn,
      vipCommunityJoined: data.vipCommunityJoined,
      isBulkBuyer: data.isBulkBuyer,
    },
  });

  await logAudit({
    userId: actorId,
    action: "update",
    entityType: "customer",
    entityId: id,
    newValue: data as Record<string, unknown>,
  });

  return customer;
}

export async function getCustomerStats() {
  const [totalClients, vipClients, transactionalOptInCount, customers] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { vipCommunityJoined: true } }),
    prisma.customer.count({ where: { transactionalOptIn: true } }),
    prisma.customer.findMany({ select: { lifetimeValue: true } }),
  ]);

  const totalRevenue = customers.reduce((acc, c) => acc + Number(c.lifetimeValue), 0);

  return {
    totalClients,
    vipClients,
    transactionalOptInCount,
    totalRevenue,
  };
}
