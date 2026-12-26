import { CouponStatus, RuleMatchMode } from "@prisma/client";
import { getBirthdayMonth, getChildAgeSegment } from "@/lib/child-age";
import type {
  CouponConditionInput,
  CouponTargetingConfig,
} from "@/lib/validations/coupon";
import {
  getEligibleCartLines,
  type CartLineContext,
  type DiscountablePromotion,
} from "@/services/promotion-discount-engine.service";

export interface CustomerEligibilityContext {
  customerId: string | null;
  isRegistered: boolean;
  totalOrders: number;
  lifetimeValue: number;
  lastOrderAt: Date | null;
  children: Array<{
    dateOfBirth: Date;
    parentalConsentGiven: boolean;
    interestCategoryIds: string[];
  }>;
  assignedCouponIds: string[];
  shippingState: string | null;
  shippingPincode: string | null;
}

export interface EligibilityTargetCoupon extends DiscountablePromotion {
  status: CouponStatus;
  isActive: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usageLimitPerCustomer: number | null;
  usedCount: number;
  firstOrderOnly: boolean;
  newCustomersOnly: boolean;
  existingCustomersOnly: boolean;
  ruleMatchMode: RuleMatchMode;
  includedCustomerIds: string[];
  excludedCustomerIds: string[];
  conditions: CouponConditionInput[];
  customerRedeemedCount?: number;
}

export interface EligibilityCheckResult {
  eligible: boolean;
  reason?: string;
}

function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

function evaluateSingleCondition(
  condition: CouponConditionInput,
  cartLines: CartLineContext[],
  cartSubtotal: number,
  customer: CustomerEligibilityContext,
  now: Date
): boolean {
  const { field, operator, value } = condition;
  const consentedChildren = customer.children.filter((c) => c.parentalConsentGiven);
  const totalQty = cartLines.reduce((s, l) => s + l.quantity, 0);

  let actual: string | number | boolean | string[] | number[] | null = null;
  switch (field) {
    case "customer_registered":
      actual = customer.isRegistered;
      break;
    case "customer_total_orders":
      actual = customer.totalOrders;
      break;
    case "customer_lifetime_value":
      actual = customer.lifetimeValue;
      break;
    case "customer_inactive_days":
      actual = customer.lastOrderAt ? daysBetween(customer.lastOrderAt, now) : 99999;
      break;
    case "cart_subtotal":
      actual = cartSubtotal;
      break;
    case "cart_quantity":
      actual = totalQty;
      break;
    case "product_category_slug":
      actual = cartLines.map((l) => l.categorySlug || "").filter(Boolean);
      break;
    case "product_brand":
      actual = cartLines.map((l) => (l.brand || "").toLowerCase()).filter(Boolean);
      break;
    case "product_age_group":
      actual = cartLines.map((l) => l.targetAgeGroup || "").filter(Boolean);
      break;
    case "shipping_state":
      actual = (customer.shippingState || "").toLowerCase().trim();
      break;
    case "shipping_pincode":
      actual = (customer.shippingPincode || "").trim();
      break;
    case "child_age_segment":
      actual = consentedChildren.map((c) => getChildAgeSegment(c.dateOfBirth, now).key);
      break;
    case "child_birthday_month":
      actual = consentedChildren
        .map((c) => getBirthdayMonth(c.dateOfBirth))
        .filter((m): m is number => m !== null);
      break;
    case "child_interest_category_id":
      actual = consentedChildren.flatMap((c) => c.interestCategoryIds);
      break;
    case "child_count":
      actual = consentedChildren.length;
      break;
    default:
      return false;
  }

  if (actual === null) return false;

  if (Array.isArray(actual)) {
    const actualStrings = actual.map((a) => String(a).toLowerCase());
    const targetArr = Array.isArray(value)
      ? value.map((v) => String(v).toLowerCase())
      : [String(value).toLowerCase()];

    if (operator === "EQ" || operator === "CONTAINS" || operator === "IN") {
      return targetArr.some((t) => actualStrings.includes(t));
    }
    if (operator === "NEQ" || operator === "NOT_IN") {
      return !targetArr.some((t) => actualStrings.includes(t));
    }
    return false;
  }

  if (typeof actual === "boolean") {
    const targetBool = Boolean(value);
    if (operator === "EQ") return actual === targetBool;
    if (operator === "NEQ") return actual !== targetBool;
    return false;
  }

  if (typeof actual === "number") {
    const numVal = Number(value);
    if (!Number.isFinite(numVal)) return false;
    switch (operator) {
      case "EQ":
        return actual === numVal;
      case "NEQ":
        return actual !== numVal;
      case "GTE":
        return actual >= numVal;
      case "LTE":
        return actual <= numVal;
      case "GT":
        return actual > numVal;
      case "LT":
        return actual < numVal;
      case "IN":
        return Array.isArray(value) && value.map(Number).includes(actual);
      case "NOT_IN":
        return Array.isArray(value) && !value.map(Number).includes(actual);
      default:
        return false;
    }
  }

  const targetStr = String(value).toLowerCase().trim();
  const actualStr = String(actual).toLowerCase().trim();
  switch (operator) {
    case "EQ":
      return actualStr === targetStr;
    case "NEQ":
      return actualStr !== targetStr;
    case "CONTAINS":
      return actualStr.includes(targetStr);
    case "IN":
      return (
        Array.isArray(value) &&
        value.map((v) => String(v).toLowerCase().trim()).includes(actualStr)
      );
    case "NOT_IN":
      return (
        Array.isArray(value) &&
        !value.map((v) => String(v).toLowerCase().trim()).includes(actualStr)
      );
    default:
      return false;
  }
}

/**
 * Check if a child's birthday falls within the next N days.
 */
function hasUpcomingBirthdayWithinDays(
  dob: Date,
  days: number,
  referenceDate: Date
): boolean {
  const nextBirthday = new Date(
    referenceDate.getFullYear(),
    dob.getMonth(),
    dob.getDate()
  );
  if (nextBirthday < referenceDate) {
    nextBirthday.setFullYear(referenceDate.getFullYear() + 1);
  }
  const diff = daysBetween(referenceDate, nextBirthday);
  return diff >= 0 && diff <= days;
}

/**
 * Evaluate full eligibility for a coupon/promotion against the current
 * customer, cart, child profiles (with DPDP parental consent check),
 * order history, location, and validated AND/OR rules.
 */
export function evaluateCouponEligibility(params: {
  coupon: EligibilityTargetCoupon;
  cartLines: CartLineContext[];
  cartSubtotal: number;
  customer: CustomerEligibilityContext;
  now?: Date;
}): EligibilityCheckResult {
  const { coupon, cartLines, cartSubtotal, customer } = params;
  const now = params.now ?? new Date();
  const config: CouponTargetingConfig = coupon.targetingConfig ?? {};

  // 1. Lifecycle & schedule checks (server-side clock)
  if (!coupon.isActive || coupon.status === CouponStatus.PAUSED) {
    return { eligible: false, reason: `Coupon ${coupon.code} is currently paused or inactive.` };
  }
  if (coupon.status === CouponStatus.DRAFT || coupon.status === CouponStatus.ARCHIVED) {
    return { eligible: false, reason: `Coupon ${coupon.code} is not available.` };
  }
  if (coupon.startsAt && coupon.startsAt > now) {
    return { eligible: false, reason: `Coupon ${coupon.code} is not active yet.` };
  }
  if (
    coupon.status === CouponStatus.EXPIRED ||
    (coupon.expiresAt && coupon.expiresAt <= now)
  ) {
    return { eligible: false, reason: `Coupon ${coupon.code} has expired.` };
  }

  // 2. Global & per-customer usage limits
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      eligible: false,
      reason: `Coupon ${coupon.code} has reached its maximum usage limit.`,
    };
  }
  if (
    coupon.usageLimitPerCustomer !== null &&
    (coupon.customerRedeemedCount ?? 0) >= coupon.usageLimitPerCustomer
  ) {
    return {
      eligible: false,
      reason: `You have already reached the usage limit for coupon ${coupon.code}.`,
    };
  }

  // 3. Minimum cart value
  if (cartSubtotal < coupon.minOrderAmount) {
    return {
      eligible: false,
      reason: `Minimum cart value of ₹${coupon.minOrderAmount.toFixed(0)} is required for ${coupon.code}.`,
    };
  }

  // 4. Customer audience targeting
  if (
    coupon.excludedCustomerIds.length > 0 &&
    customer.customerId &&
    coupon.excludedCustomerIds.includes(customer.customerId)
  ) {
    return { eligible: false, reason: `Coupon ${coupon.code} is not applicable to your account.` };
  }

  if (
    coupon.includedCustomerIds.length > 0 ||
    coupon.discountType === "CUSTOMER_SPECIFIC"
  ) {
    const isIncluded =
      Boolean(customer.customerId && coupon.includedCustomerIds.includes(customer.customerId)) ||
      customer.assignedCouponIds.includes(coupon.id);
    if (!isIncluded) {
      return { eligible: false, reason: `Coupon ${coupon.code} is reserved for selected customers.` };
    }
  }

  if (coupon.firstOrderOnly || coupon.newCustomersOnly) {
    if (customer.totalOrders > 0) {
      return { eligible: false, reason: `Coupon ${coupon.code} is valid on your first order only.` };
    }
  }

  if (coupon.existingCustomersOnly && customer.totalOrders < 1) {
    return { eligible: false, reason: `Coupon ${coupon.code} is reserved for existing customers.` };
  }

  if (config.customerAudience === "REGISTERED" && !customer.isRegistered) {
    return { eligible: false, reason: `Please sign in to use coupon ${coupon.code}.` };
  }
  if (config.customerAudience === "FIRST_TIME" && customer.totalOrders > 0) {
    return { eligible: false, reason: `Coupon ${coupon.code} is valid for first-time customers.` };
  }
  if (config.customerAudience === "EXISTING" && customer.totalOrders < 1) {
    return { eligible: false, reason: `Coupon ${coupon.code} is valid for existing customers.` };
  }

  // 5. Order history targeting
  if (
    config.minPreviousOrders !== null &&
    config.minPreviousOrders !== undefined &&
    customer.totalOrders < config.minPreviousOrders
  ) {
    return {
      eligible: false,
      reason: `At least ${config.minPreviousOrders} previous order(s) required for ${coupon.code}.`,
    };
  }
  if (
    config.minLifetimeValue !== null &&
    config.minLifetimeValue !== undefined &&
    customer.lifetimeValue < config.minLifetimeValue
  ) {
    return {
      eligible: false,
      reason: `Minimum lifetime spend of ₹${config.minLifetimeValue} required for ${coupon.code}.`,
    };
  }
  if (config.inactiveDaysMin !== null && config.inactiveDaysMin !== undefined) {
    const inactiveDays = customer.lastOrderAt
      ? daysBetween(customer.lastOrderAt, now)
      : 99999;
    if (inactiveDays < config.inactiveDaysMin) {
      return {
        eligible: false,
        reason: `Coupon ${coupon.code} is only available to returning customers inactive for ${config.inactiveDaysMin}+ days.`,
      };
    }
  }

  // 6. Location targeting
  if (config.states && config.states.length > 0) {
    const stateSet = new Set(config.states.map((s) => s.toLowerCase().trim()));
    if (
      !customer.shippingState ||
      !stateSet.has(customer.shippingState.toLowerCase().trim())
    ) {
      return { eligible: false, reason: `Coupon ${coupon.code} is not valid in your delivery state.` };
    }
  }
  if (config.pincodes && config.pincodes.length > 0) {
    const pinSet = new Set(config.pincodes.map((p) => p.trim()));
    if (!customer.shippingPincode || !pinSet.has(customer.shippingPincode.trim())) {
      return { eligible: false, reason: `Coupon ${coupon.code} is not valid for your PIN code.` };
    }
  }

  // 7. Child-profile targeting (strictly respects DPDP parental consent)
  const needsChildCheck =
    (config.childAgeSegments?.length ?? 0) > 0 ||
    (config.childBirthdayMonths?.length ?? 0) > 0 ||
    (config.upcomingBirthdayDays ?? 0) > 0 ||
    (config.childInterestCategoryIds?.length ?? 0) > 0 ||
    (config.minChildrenCount ?? 0) > 0;

  if (needsChildCheck) {
    const consentedChildren = customer.children.filter((c) => c.parentalConsentGiven);
    if (consentedChildren.length === 0) {
      return {
        eligible: false,
        reason: `Add a child profile in My Little Ones to unlock ${coupon.code}.`,
      };
    }
    if (
      config.minChildrenCount &&
      consentedChildren.length < config.minChildrenCount
    ) {
      return {
        eligible: false,
        reason: `This offer requires at least ${config.minChildrenCount} child profile(s).`,
      };
    }

    const childMatch = consentedChildren.some((child) => {
      if (config.childAgeSegments && config.childAgeSegments.length > 0) {
        const segKey = getChildAgeSegment(child.dateOfBirth, now).key;
        if (!config.childAgeSegments.includes(segKey)) return false;
      }
      if (config.childBirthdayMonths && config.childBirthdayMonths.length > 0) {
        const month = getBirthdayMonth(child.dateOfBirth);
        if (!month || !config.childBirthdayMonths.includes(month)) return false;
      }
      if (config.upcomingBirthdayDays && config.upcomingBirthdayDays > 0) {
        if (
          !hasUpcomingBirthdayWithinDays(
            child.dateOfBirth,
            config.upcomingBirthdayDays,
            now
          )
        ) {
          return false;
        }
      }
      if (
        config.childInterestCategoryIds &&
        config.childInterestCategoryIds.length > 0
      ) {
        const hasInterest = config.childInterestCategoryIds.some((id) =>
          child.interestCategoryIds.includes(id)
        );
        if (!hasInterest) return false;
      }
      return true;
    });

    if (!childMatch) {
      return {
        eligible: false,
        reason: `Coupon ${coupon.code} is tailored for a different child age group or offer criteria.`,
      };
    }
  }

  // 8. Product / category / brand / quantity eligibility
  const eligibleLines = getEligibleCartLines(cartLines, coupon);
  if (eligibleLines.length === 0) {
    return {
      eligible: false,
      reason: `None of the items in your cart are eligible for coupon ${coupon.code}.`,
    };
  }
  const eligibleQty = eligibleLines.reduce((sum, l) => sum + l.quantity, 0);
  if (
    coupon.minEligibleQuantity !== null &&
    eligibleQty < coupon.minEligibleQuantity
  ) {
    return {
      eligible: false,
      reason: `Add at least ${coupon.minEligibleQuantity} eligible item(s) to use ${coupon.code}.`,
    };
  }

  // 9. Structured AND / OR rule conditions
  if (coupon.conditions.length > 0) {
    const results = coupon.conditions.map((c) =>
      evaluateSingleCondition(c, cartLines, cartSubtotal, customer, now)
    );
    const passed =
      coupon.ruleMatchMode === RuleMatchMode.ANY
        ? results.some(Boolean)
        : results.every(Boolean);

    if (!passed) {
      return {
        eligible: false,
        reason: `Your order does not meet the eligibility conditions for coupon ${coupon.code}.`,
      };
    }
  }

  return { eligible: true };
}
