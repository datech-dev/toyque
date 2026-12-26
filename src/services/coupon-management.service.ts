import crypto from "crypto";
import {
  CouponRedemptionStatus,
  CouponStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { logAudit } from "@/services/audit.service";
import {
  createCouponSchema,
  createCampaignSchema,
  type CreateCouponInput,
  type CreateCampaignInput,
} from "@/lib/validations/coupon";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCouponCode(prefix = "TOY", randomLength = 6): string {
  const cleanPrefix = prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const bytes = crypto.randomBytes(randomLength);
  let suffix = "";
  for (let i = 0; i < randomLength; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return cleanPrefix ? `${cleanPrefix}${suffix}` : suffix;
}

export function generateUniqueCouponCodes(
  prefix: string,
  count: number,
  length = 6
): string[] {
  const codes = new Set<string>();
  let attempts = 0;
  const maxAttempts = count * 10;
  while (codes.size < count && attempts < maxAttempts) {
    codes.add(generateCouponCode(prefix, length));
    attempts += 1;
  }
  return Array.from(codes);
}

function serializeAdminCoupon(coupon: any) {
  return {
    ...coupon,
    discountValue: Number(coupon.discountValue),
    minOrderAmount: Number(coupon.minOrderAmount),
    maxDiscountAmount: coupon.maxDiscountAmount
      ? Number(coupon.maxDiscountAmount)
      : null,
    startsAt: coupon.startsAt ? coupon.startsAt.toISOString() : null,
    expiresAt: coupon.expiresAt ? coupon.expiresAt.toISOString() : null,
    createdAt: coupon.createdAt.toISOString(),
    updatedAt: coupon.updatedAt.toISOString(),
  };
}

export async function listAdminCoupons(filters?: {
  search?: string;
  status?: CouponStatus;
  promotionType?: "COUPON" | "AUTOMATIC" | "TARGETED";
}) {
  const where: Prisma.CouponWhereInput = {};
  if (filters?.status) where.status = filters.status;
  if (filters?.promotionType) where.promotionType = filters.promotionType;
  if (filters?.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [coupons, redemptions] = await Promise.all([
    prisma.coupon.findMany({
      where,
      include: {
        conditions: true,
        productRules: true,
        categoryRules: true,
        customerRules: true,
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.couponRedemption.findMany({
      where: { status: CouponRedemptionStatus.REDEEMED },
      select: {
        couponId: true,
        discountAmount: true,
        grossOrderValue: true,
        netOrderValue: true,
      },
    }),
  ]);

  const now = new Date();
  const statsByCoupon = new Map<
    string,
    { redemptions: number; discountGiven: number; revenue: number }
  >();
  for (const r of redemptions) {
    const prev = statsByCoupon.get(r.couponId) ?? {
      redemptions: 0,
      discountGiven: 0,
      revenue: 0,
    };
    statsByCoupon.set(r.couponId, {
      redemptions: prev.redemptions + 1,
      discountGiven: prev.discountGiven + Number(r.discountAmount),
      revenue: prev.revenue + Number(r.netOrderValue),
    });
  }

  let totalRedemptions = 0;
  let totalDiscountGiven = 0;
  let totalRevenue = 0;
  let activeCount = 0;
  let scheduledCount = 0;
  let expiredCount = 0;

  const items = coupons.map((c) => {
    const s = statsByCoupon.get(c.id) ?? {
      redemptions: c.usedCount,
      discountGiven: 0,
      revenue: 0,
    };
    totalRedemptions += s.redemptions;
    totalDiscountGiven += s.discountGiven;
    totalRevenue += s.revenue;

    const isExpired =
      c.status === CouponStatus.EXPIRED || (c.expiresAt && c.expiresAt <= now);
    const isScheduled =
      c.status === CouponStatus.ACTIVE && c.startsAt && c.startsAt > now;

    if (isExpired) expiredCount += 1;
    else if (isScheduled) scheduledCount += 1;
    else if (c.isActive && c.status === CouponStatus.ACTIVE) activeCount += 1;

    return {
      ...serializeAdminCoupon(c),
      stats: {
        redemptions: s.redemptions,
        discountGiven: Math.round(s.discountGiven * 100) / 100,
        revenue: Math.round(s.revenue * 100) / 100,
      },
    };
  });

  return {
    summary: {
      totalCoupons: coupons.length,
      activeCoupons: activeCount,
      scheduledCoupons: scheduledCount,
      expiredCoupons: expiredCount,
      totalRedemptions,
      totalDiscountGiven: Math.round(totalDiscountGiven * 100) / 100,
      revenueGenerated: Math.round(totalRevenue * 100) / 100,
      averageOrderValue:
        totalRedemptions > 0
          ? Math.round((totalRevenue / totalRedemptions) * 100) / 100
          : 0,
    },
    coupons: items,
  };
}

export async function getAdminCouponById(id: string) {
  const coupon = await prisma.coupon.findUnique({
    where: { id },
    include: {
      conditions: true,
      productRules: { include: { product: { select: { id: true, name: true } } } },
      categoryRules: { include: { category: { select: { id: true, name: true, slug: true } } } },
      customerRules: { include: { customer: { select: { id: true, fullName: true, phone: true } } } },
      redemptions: {
        include: {
          order: { select: { orderNumber: true, status: true, createdAt: true } },
          customer: { select: { fullName: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });
  if (!coupon) throw new NotFoundError("Coupon", id);
  return serializeAdminCoupon(coupon);
}

export async function createAdminCoupon(
  input: CreateCouponInput,
  adminUserId: string
) {
  const parsed = createCouponSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid coupon configuration."
    );
  }
  const data = parsed.data;

  const exists = await prisma.coupon.findUnique({
    where: { code: data.code },
    select: { id: true },
  });
  if (exists) {
    throw new ConflictError(`Coupon code "${data.code}" already exists.`);
  }

  const created = await prisma.$transaction(async (tx) => {
    const coupon = await tx.coupon.create({
      data: {
        name: data.name,
        code: data.code,
        description: data.description || null,
        internalDescription: data.internalDescription || null,
        promotionType: data.promotionType,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount,
        maxDiscountAmount: data.maxDiscountAmount ?? null,
        minEligibleQuantity: data.minEligibleQuantity ?? null,
        maxEligibleQuantity: data.maxEligibleQuantity ?? null,
        buyQuantity: data.buyQuantity ?? null,
        getQuantity: data.getQuantity ?? null,
        usageLimit: data.usageLimit ?? null,
        usageLimitPerCustomer: data.usageLimitPerCustomer ?? null,
        firstOrderOnly: data.firstOrderOnly,
        newCustomersOnly: data.newCustomersOnly,
        existingCustomersOnly: data.existingCustomersOnly,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        status: data.status,
        isActive: data.status === "ACTIVE" ? data.isActive : false,
        isStackable: data.isStackable,
        isExclusive: data.isExclusive,
        priority: data.priority,
        ruleMatchMode: data.ruleMatchMode,
        codePrefix: data.codePrefix || null,
        targetingConfig: (data.targetingConfig ?? {}) as Prisma.InputJsonValue,
        createdById: adminUserId,
      },
    });

    if (data.conditions.length > 0) {
      await tx.couponCondition.createMany({
        data: data.conditions.map((c) => ({
          couponId: coupon.id,
          field: c.field,
          operator: c.operator,
          valueJson: c.value as Prisma.InputJsonValue,
          groupIndex: c.groupIndex ?? 0,
        })),
      });
    }

    const productRuleRows = [
      ...data.productIds.map((productId) => ({
        couponId: coupon.id,
        productId,
        isExcluded: false,
      })),
      ...data.excludedProductIds.map((productId) => ({
        couponId: coupon.id,
        productId,
        isExcluded: true,
      })),
    ];
    if (productRuleRows.length > 0) {
      await tx.couponProductRule.createMany({
        data: productRuleRows,
        skipDuplicates: true,
      });
    }

    const categoryRuleRows = [
      ...data.categoryIds.map((categoryId) => ({
        couponId: coupon.id,
        categoryId,
        isExcluded: false,
      })),
      ...data.excludedCategoryIds.map((categoryId) => ({
        couponId: coupon.id,
        categoryId,
        isExcluded: true,
      })),
    ];
    if (categoryRuleRows.length > 0) {
      await tx.couponCategoryRule.createMany({
        data: categoryRuleRows,
        skipDuplicates: true,
      });
    }

    if (data.customerIds.length > 0) {
      await tx.couponCustomerRule.createMany({
        data: data.customerIds.map((customerId) => ({
          couponId: coupon.id,
          customerId,
          isExcluded: false,
        })),
        skipDuplicates: true,
      });
    }

    return coupon;
  });

  await logAudit({
    userId: adminUserId,
    action: "create",
    entityType: "coupon",
    entityId: created.id,
    newValue: { code: created.code, name: created.name, discountType: created.discountType },
  });

  return serializeAdminCoupon(created);
}

export async function updateAdminCoupon(
  id: string,
  input: CreateCouponInput,
  adminUserId: string
) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Coupon", id);

  const parsed = createCouponSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid coupon update."
    );
  }
  const data = parsed.data;

  if (data.code !== existing.code) {
    const clash = await prisma.coupon.findUnique({ where: { code: data.code } });
    if (clash) throw new ConflictError(`Coupon code "${data.code}" already exists.`);
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.couponCondition.deleteMany({ where: { couponId: id } });
    await tx.couponProductRule.deleteMany({ where: { couponId: id } });
    await tx.couponCategoryRule.deleteMany({ where: { couponId: id } });
    await tx.couponCustomerRule.deleteMany({ where: { couponId: id } });

    const coupon = await tx.coupon.update({
      where: { id },
      data: {
        name: data.name,
        code: data.code,
        description: data.description || null,
        internalDescription: data.internalDescription || null,
        promotionType: data.promotionType,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount,
        maxDiscountAmount: data.maxDiscountAmount ?? null,
        minEligibleQuantity: data.minEligibleQuantity ?? null,
        maxEligibleQuantity: data.maxEligibleQuantity ?? null,
        buyQuantity: data.buyQuantity ?? null,
        getQuantity: data.getQuantity ?? null,
        usageLimit: data.usageLimit ?? null,
        usageLimitPerCustomer: data.usageLimitPerCustomer ?? null,
        firstOrderOnly: data.firstOrderOnly,
        newCustomersOnly: data.newCustomersOnly,
        existingCustomersOnly: data.existingCustomersOnly,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        status: data.status,
        isActive: data.status === "ACTIVE" ? data.isActive : false,
        isStackable: data.isStackable,
        isExclusive: data.isExclusive,
        priority: data.priority,
        ruleMatchMode: data.ruleMatchMode,
        codePrefix: data.codePrefix || null,
        targetingConfig: (data.targetingConfig ?? {}) as Prisma.InputJsonValue,
      },
    });

    if (data.conditions.length > 0) {
      await tx.couponCondition.createMany({
        data: data.conditions.map((c) => ({
          couponId: id,
          field: c.field,
          operator: c.operator,
          valueJson: c.value as Prisma.InputJsonValue,
          groupIndex: c.groupIndex ?? 0,
        })),
      });
    }

    const productRuleRows = [
      ...data.productIds.map((productId) => ({ couponId: id, productId, isExcluded: false })),
      ...data.excludedProductIds.map((productId) => ({ couponId: id, productId, isExcluded: true })),
    ];
    if (productRuleRows.length > 0) {
      await tx.couponProductRule.createMany({ data: productRuleRows, skipDuplicates: true });
    }

    const categoryRuleRows = [
      ...data.categoryIds.map((categoryId) => ({ couponId: id, categoryId, isExcluded: false })),
      ...data.excludedCategoryIds.map((categoryId) => ({ couponId: id, categoryId, isExcluded: true })),
    ];
    if (categoryRuleRows.length > 0) {
      await tx.couponCategoryRule.createMany({ data: categoryRuleRows, skipDuplicates: true });
    }

    if (data.customerIds.length > 0) {
      await tx.couponCustomerRule.createMany({
        data: data.customerIds.map((customerId) => ({ couponId: id, customerId, isExcluded: false })),
        skipDuplicates: true,
      });
    }

    return coupon;
  });

  await logAudit({
    userId: adminUserId,
    action: "update",
    entityType: "coupon",
    entityId: id,
    newValue: { code: updated.code, status: updated.status },
  });

  return serializeAdminCoupon(updated);
}

export async function updateCouponStatus(
  id: string,
  status: CouponStatus,
  adminUserId: string
) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Coupon", id);

  const updated = await prisma.coupon.update({
    where: { id },
    data: {
      status,
      isActive: status === CouponStatus.ACTIVE,
    },
  });

  await logAudit({
    userId: adminUserId,
    action: "status_change",
    entityType: "coupon",
    entityId: id,
    oldValue: { status: existing.status },
    newValue: { status },
  });

  return serializeAdminCoupon(updated);
}

export async function duplicateAdminCoupon(id: string, adminUserId: string) {
  const source = await prisma.coupon.findUnique({
    where: { id },
    include: {
      conditions: true,
      productRules: true,
      categoryRules: true,
      customerRules: true,
    },
  });
  if (!source) throw new NotFoundError("Coupon", id);

  const newCode = generateCouponCode(`${source.code.slice(0, 6)}`, 4);
  const copy = await prisma.$transaction(async (tx) => {
    const created = await tx.coupon.create({
      data: {
        name: `${source.name || source.code} (Copy)`,
        code: newCode,
        description: source.description,
        internalDescription: source.internalDescription,
        promotionType: source.promotionType,
        discountType: source.discountType,
        discountValue: source.discountValue,
        minOrderAmount: source.minOrderAmount,
        maxDiscountAmount: source.maxDiscountAmount,
        minEligibleQuantity: source.minEligibleQuantity,
        maxEligibleQuantity: source.maxEligibleQuantity,
        buyQuantity: source.buyQuantity,
        getQuantity: source.getQuantity,
        usageLimit: source.usageLimit,
        usageLimitPerCustomer: source.usageLimitPerCustomer,
        firstOrderOnly: source.firstOrderOnly,
        newCustomersOnly: source.newCustomersOnly,
        existingCustomersOnly: source.existingCustomersOnly,
        startsAt: source.startsAt,
        expiresAt: source.expiresAt,
        status: CouponStatus.DRAFT,
        isActive: false,
        isStackable: source.isStackable,
        isExclusive: source.isExclusive,
        priority: source.priority,
        ruleMatchMode: source.ruleMatchMode,
        targetingConfig: (source.targetingConfig ?? {}) as Prisma.InputJsonValue,
        createdById: adminUserId,
      },
    });

    if (source.conditions.length > 0) {
      await tx.couponCondition.createMany({
        data: source.conditions.map((c) => ({
          couponId: created.id,
          field: c.field,
          operator: c.operator,
          valueJson: c.valueJson as Prisma.InputJsonValue,
          groupIndex: c.groupIndex,
        })),
      });
    }
    if (source.productRules.length > 0) {
      await tx.couponProductRule.createMany({
        data: source.productRules.map((r) => ({
          couponId: created.id,
          productId: r.productId,
          isExcluded: r.isExcluded,
        })),
      });
    }
    if (source.categoryRules.length > 0) {
      await tx.couponCategoryRule.createMany({
        data: source.categoryRules.map((r) => ({
          couponId: created.id,
          categoryId: r.categoryId,
          isExcluded: r.isExcluded,
        })),
      });
    }
    return created;
  });

  await logAudit({
    userId: adminUserId,
    action: "duplicate",
    entityType: "coupon",
    entityId: copy.id,
    newValue: { sourceId: id, code: copy.code },
  });

  return serializeAdminCoupon(copy);
}

export async function archiveOrDeleteAdminCoupon(id: string, adminUserId: string) {
  const existing = await prisma.coupon.findUnique({
    where: { id },
    include: { _count: { select: { redemptions: true } } },
  });
  if (!existing) throw new NotFoundError("Coupon", id);

  if (existing._count.redemptions > 0) {
    // Preserve historical financial audit trail — archive instead of hard-deleting
    await prisma.coupon.update({
      where: { id },
      data: { status: CouponStatus.ARCHIVED, isActive: false },
    });
    await logAudit({
      userId: adminUserId,
      action: "archive",
      entityType: "coupon",
      entityId: id,
    });
    return { action: "ARCHIVED" as const };
  }

  await prisma.coupon.delete({ where: { id } });
  await logAudit({
    userId: adminUserId,
    action: "delete",
    entityType: "coupon",
    entityId: id,
  });
  return { action: "DELETED" as const };
}

/**
 * Campaign foundation CRUD (no bulk messaging sent).
 */
export async function listCampaigns() {
  return prisma.promotionCampaign.findMany({
    include: {
      coupons: {
        include: {
          coupon: { select: { id: true, code: true, name: true, status: true, discountType: true, discountValue: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createCampaign(
  input: CreateCampaignInput,
  adminUserId: string
) {
  const parsed = createCampaignSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid campaign details.");
  }
  const data = parsed.data;

  const created = await prisma.promotionCampaign.create({
    data: {
      name: data.name,
      description: data.description || null,
      campaignType: data.campaignType,
      status: data.status,
      triggerConfig: (data.triggerConfig ?? {}) as Prisma.InputJsonValue,
      audienceConfig: (data.audienceConfig ?? {}) as Prisma.InputJsonValue,
      startsAt: data.startsAt ? new Date(data.startsAt) : null,
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
      createdById: adminUserId,
      ...(data.couponIds.length > 0
        ? {
            coupons: {
              create: data.couponIds.map((couponId) => ({ couponId })),
            },
          }
        : {}),
    },
  });

  await logAudit({
    userId: adminUserId,
    action: "create",
    entityType: "promotion_campaign",
    entityId: created.id,
    newValue: { name: created.name, campaignType: created.campaignType },
  });

  return created;
}

/**
 * Offer Analytics & Performance Report with date range filters.
 */
export async function getCouponAnalytics(params?: {
  from?: Date;
  to?: Date;
  couponId?: string;
}) {
  const where: Prisma.CouponRedemptionWhereInput = {
    status: CouponRedemptionStatus.REDEEMED,
  };
  if (params?.couponId) where.couponId = params.couponId;
  if (params?.from || params?.to) {
    where.redeemedAt = {};
    if (params.from) where.redeemedAt.gte = params.from;
    if (params.to) where.redeemedAt.lte = params.to;
  }

  const [redemptions, allCoupons] = await Promise.all([
    prisma.couponRedemption.findMany({
      where,
      include: {
        coupon: { select: { id: true, code: true, name: true, discountType: true, expiresAt: true, status: true } },
      },
      orderBy: { redeemedAt: "desc" },
    }),
    prisma.coupon.findMany({
      select: { id: true, code: true, name: true, expiresAt: true, status: true, usedCount: true },
    }),
  ]);

  const uniqueCustomers = new Set<string>();
  let totalDiscountGiven = 0;
  let grossOrderValue = 0;
  let netRevenue = 0;
  let firstTimeCount = 0;
  let returningCount = 0;

  const perCoupon = new Map<
    string,
    {
      couponId: string;
      code: string;
      name: string;
      usage: number;
      uniqueCustomers: Set<string>;
      discountGiven: number;
      grossValue: number;
      netRevenue: number;
    }
  >();

  for (const r of redemptions) {
    uniqueCustomers.add(r.customerId);
    const disc = Number(r.discountAmount);
    const gross = Number(r.grossOrderValue);
    const net = Number(r.netOrderValue);
    totalDiscountGiven += disc;
    grossOrderValue += gross;
    netRevenue += net;
    if (r.isFirstOrder) firstTimeCount += 1;
    else returningCount += 1;

    const entry = perCoupon.get(r.couponId) ?? {
      couponId: r.couponId,
      code: r.coupon.code,
      name: r.coupon.name || r.coupon.code,
      usage: 0,
      uniqueCustomers: new Set<string>(),
      discountGiven: 0,
      grossValue: 0,
      netRevenue: 0,
    };
    entry.usage += 1;
    entry.uniqueCustomers.add(r.customerId);
    entry.discountGiven += disc;
    entry.grossValue += gross;
    entry.netRevenue += net;
    perCoupon.set(r.couponId, entry);
  }

  const now = new Date();
  const expiredUnused = allCoupons.filter(
    (c) =>
      c.usedCount === 0 &&
      (c.status === CouponStatus.EXPIRED || (c.expiresAt && c.expiresAt <= now))
  );

  const popularCoupons = Array.from(perCoupon.values())
    .map((e) => ({
      couponId: e.couponId,
      code: e.code,
      name: e.name,
      usage: e.usage,
      uniqueCustomers: e.uniqueCustomers.size,
      discountGiven: Math.round(e.discountGiven * 100) / 100,
      grossValue: Math.round(e.grossValue * 100) / 100,
      netRevenue: Math.round(e.netRevenue * 100) / 100,
      averageOrderValue:
        e.usage > 0 ? Math.round((e.netRevenue / e.usage) * 100) / 100 : 0,
    }))
    .sort((a, b) => b.usage - a.usage);

  return {
    summary: {
      totalUsage: redemptions.length,
      uniqueCustomers: uniqueCustomers.size,
      totalDiscountGiven: Math.round(totalDiscountGiven * 100) / 100,
      grossOrderValue: Math.round(grossOrderValue * 100) / 100,
      netRevenue: Math.round(netRevenue * 100) / 100,
      averageOrderValue:
        redemptions.length > 0
          ? Math.round((netRevenue / redemptions.length) * 100) / 100
          : 0,
      firstTimeCustomers: firstTimeCount,
      returningCustomers: returningCount,
      expiredUnusedCount: expiredUnused.length,
    },
    popularCoupons,
    expiredUnused: expiredUnused.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name || c.code,
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    })),
  };
}
