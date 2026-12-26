import { prisma } from "@/lib/prisma";
import {
  getBirthdayMonth,
  getChildAgeSegment,
  type ChildAgeSegmentKey,
} from "@/lib/child-age";

export interface CustomerSegmentCriteria {
  /** 1 = January .. 12 = December */
  birthdayMonth?: number;
  /** Child age segment derived dynamically from DOB */
  ageSegment?: ChildAgeSegmentKey;
  /** Product category ID selected in a child profile's interests */
  interestCategoryId?: string;
  /** Product category ID from customer's prior order history */
  purchasedCategoryId?: string;
  /** Require at least N completed/non-cancelled orders */
  minOrders?: number;
  /** Require customer marketing opt-in (defaults to true for campaign safety) */
  requireMarketingOptIn?: boolean;
  /** Require verifiable parental consent on matched child profiles */
  requireParentalConsent?: boolean;
}

export interface SegmentableCustomerRecord {
  id: string;
  marketingOptIn: boolean;
  totalOrders: number;
  children: Array<{
    dateOfBirth: Date;
    parentalConsentGiven: boolean;
    interestCategoryIds: string[];
  }>;
  purchasedCategoryIds: string[];
}

/**
 * Pure segmentation evaluator — reusable for future personalised offer campaigns
 * (birthday month offers, age-transition picks, interest-based offers, etc.).
 *
 * Privacy guard: never uses children's personal data for restricted behavioural
 * advertising; always respects parentalConsentGiven and marketingOptIn flags.
 */
export function matchesCustomerSegment(
  customer: SegmentableCustomerRecord,
  criteria: CustomerSegmentCriteria,
  referenceDate: Date = new Date()
): boolean {
  const requireMarketingOptIn = criteria.requireMarketingOptIn ?? true;
  const requireParentalConsent = criteria.requireParentalConsent ?? true;

  if (requireMarketingOptIn && !customer.marketingOptIn) {
    return false;
  }

  if (criteria.minOrders !== undefined && customer.totalOrders < criteria.minOrders) {
    return false;
  }

  if (criteria.purchasedCategoryId) {
    if (!customer.purchasedCategoryIds.includes(criteria.purchasedCategoryId)) {
      return false;
    }
  }

  const needsChildCheck =
    criteria.birthdayMonth !== undefined ||
    criteria.ageSegment !== undefined ||
    criteria.interestCategoryId !== undefined;

  if (needsChildCheck) {
    const eligibleChildren = requireParentalConsent
      ? customer.children.filter((c) => c.parentalConsentGiven)
      : customer.children;

    const childMatched = eligibleChildren.some((child) => {
      if (
        criteria.birthdayMonth !== undefined &&
        getBirthdayMonth(child.dateOfBirth) !== criteria.birthdayMonth
      ) {
        return false;
      }
      if (
        criteria.ageSegment !== undefined &&
        getChildAgeSegment(child.dateOfBirth, referenceDate).key !==
          criteria.ageSegment
      ) {
        return false;
      }
      if (
        criteria.interestCategoryId !== undefined &&
        !child.interestCategoryIds.includes(criteria.interestCategoryId)
      ) {
        return false;
      }
      return true;
    });

    if (!childMatched) return false;
  }

  return true;
}

/**
 * Internal server-side segmentation foundation query.
 * Returns only customer IDs and aggregate counts — does NOT expose child names
 * or send any promotional messages.
 */
export async function queryCustomerSegmentIds(
  criteria: CustomerSegmentCriteria,
  referenceDate: Date = new Date()
): Promise<{ totalMatched: number; customerIds: string[] }> {
  const requireMarketingOptIn = criteria.requireMarketingOptIn ?? true;

  const customers = await prisma.customer.findMany({
    where: {
      isActive: true,
      ...(requireMarketingOptIn ? { marketingOptIn: true } : {}),
      ...(criteria.minOrders !== undefined
        ? { totalOrders: { gte: criteria.minOrders } }
        : {}),
    },
    select: {
      id: true,
      marketingOptIn: true,
      totalOrders: true,
      children: {
        select: {
          dateOfBirth: true,
          parentalConsentGiven: true,
          interests: { select: { categoryId: true } },
        },
      },
      orders: {
        where: { status: { not: "CANCELLED" } },
        select: {
          items: {
            select: {
              variant: {
                select: {
                  product: { select: { categoryId: true, subcategoryId: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  const matchedIds: string[] = [];
  for (const c of customers) {
    const purchasedSet = new Set<string>();
    for (const order of c.orders) {
      for (const item of order.items) {
        const prod = item.variant?.product;
        if (prod?.categoryId) purchasedSet.add(prod.categoryId);
        if (prod?.subcategoryId) purchasedSet.add(prod.subcategoryId);
      }
    }

    const record: SegmentableCustomerRecord = {
      id: c.id,
      marketingOptIn: c.marketingOptIn,
      totalOrders: c.totalOrders,
      children: c.children.map((ch) => ({
        dateOfBirth: ch.dateOfBirth,
        parentalConsentGiven: ch.parentalConsentGiven,
        interestCategoryIds: ch.interests.map((i) => i.categoryId),
      })),
      purchasedCategoryIds: Array.from(purchasedSet),
    };

    if (matchesCustomerSegment(record, criteria, referenceDate)) {
      matchedIds.push(c.id);
    }
  }

  return { totalMatched: matchedIds.length, customerIds: matchedIds };
}
