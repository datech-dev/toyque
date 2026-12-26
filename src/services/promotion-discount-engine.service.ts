import { CouponDiscountType, PromotionType } from "@prisma/client";
import type { CouponTargetingConfig } from "@/lib/validations/coupon";

export interface CartLineContext {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  categoryId: string;
  categorySlug: string | null;
  subcategoryId: string | null;
  brand: string | null;
  targetAgeGroup: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface DiscountablePromotion {
  id: string;
  name: string;
  code: string;
  description: string | null;
  promotionType: PromotionType;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  minEligibleQuantity: number | null;
  maxEligibleQuantity: number | null;
  buyQuantity: number | null;
  getQuantity: number | null;
  isStackable: boolean;
  isExclusive: boolean;
  priority: number;
  targetingConfig: CouponTargetingConfig | null;
  includedProductIds: string[];
  excludedProductIds: string[];
  includedCategoryIds: string[];
  excludedCategoryIds: string[];
}

export interface ComputedDiscountResult {
  promotionId: string;
  code: string;
  name: string;
  promotionType: PromotionType;
  discountType: CouponDiscountType;
  discountValue: number;
  discountAmount: number;
  shippingDiscountAmount: number;
  eligibleSubtotal: number;
  eligibleQuantity: number;
  description: string | null;
}

function roundMoney(amount: number): number {
  return Math.round(Math.max(0, amount) * 100) / 100;
}

/**
 * Filter cart lines eligible for a specific promotion based on product, category,
 * brand, age-group, and minimum product price rules.
 */
export function getEligibleCartLines(
  lines: CartLineContext[],
  promo: DiscountablePromotion
): CartLineContext[] {
  const incProducts = new Set(promo.includedProductIds);
  const excProducts = new Set(promo.excludedProductIds);
  const incCats = new Set(promo.includedCategoryIds);
  const excCats = new Set(promo.excludedCategoryIds);
  const brands = new Set(
    (promo.targetingConfig?.brands ?? []).map((b) => b.toLowerCase().trim())
  );
  const ageGroups = new Set(
    (promo.targetingConfig?.productAgeGroups ?? []).map((a) => a.toLowerCase().trim())
  );
  const minProductPrice = promo.targetingConfig?.minProductPrice ?? null;

  return lines.filter((line) => {
    if (excProducts.has(line.productId)) return false;
    if (excCats.has(line.categoryId)) return false;
    if (line.subcategoryId && excCats.has(line.subcategoryId)) return false;

    if (incProducts.size > 0 && !incProducts.has(line.productId)) return false;
    if (incCats.size > 0) {
      const catMatch =
        incCats.has(line.categoryId) ||
        Boolean(line.subcategoryId && incCats.has(line.subcategoryId));
      if (!catMatch) return false;
    }

    if (brands.size > 0) {
      if (!line.brand || !brands.has(line.brand.toLowerCase().trim())) return false;
    }
    if (ageGroups.size > 0) {
      if (
        !line.targetAgeGroup ||
        !ageGroups.has(line.targetAgeGroup.toLowerCase().trim())
      ) {
        return false;
      }
    }
    if (minProductPrice !== null && line.unitPrice < minProductPrice) {
      return false;
    }

    return true;
  });
}

/**
 * Pure, extensible discount calculation engine supporting all 10 TOYQUE discount types.
 * Never trusts client-computed discount amounts.
 */
export function calculatePromotionDiscount(params: {
  promotion: DiscountablePromotion;
  lines: CartLineContext[];
  cartSubtotal: number;
  shippingFee: number;
}): ComputedDiscountResult {
  const { promotion, lines, cartSubtotal, shippingFee } = params;
  const eligibleLines = getEligibleCartLines(lines, promotion);
  const eligibleSubtotal = roundMoney(
    eligibleLines.reduce((sum, l) => sum + l.lineTotal, 0)
  );
  const eligibleQuantity = eligibleLines.reduce((sum, l) => sum + l.quantity, 0);

  let discountAmount = 0;
  let shippingDiscountAmount = 0;

  if (cartSubtotal <= 0 || cartSubtotal < promotion.minOrderAmount) {
    return {
      promotionId: promotion.id,
      code: promotion.code,
      name: promotion.name || promotion.code,
      promotionType: promotion.promotionType,
      discountType: promotion.discountType,
      discountValue: promotion.discountValue,
      discountAmount: 0,
      shippingDiscountAmount: 0,
      eligibleSubtotal,
      eligibleQuantity,
      description: promotion.description,
    };
  }

  if (
    promotion.minEligibleQuantity !== null &&
    eligibleQuantity < promotion.minEligibleQuantity
  ) {
    return {
      promotionId: promotion.id,
      code: promotion.code,
      name: promotion.name || promotion.code,
      promotionType: promotion.promotionType,
      discountType: promotion.discountType,
      discountValue: promotion.discountValue,
      discountAmount: 0,
      shippingDiscountAmount: 0,
      eligibleSubtotal,
      eligibleQuantity,
      description: promotion.description,
    };
  }

  // Cap eligible base when maxEligibleQuantity is configured
  let cappedEligibleSubtotal = eligibleSubtotal;
  if (
    promotion.maxEligibleQuantity !== null &&
    eligibleQuantity > promotion.maxEligibleQuantity
  ) {
    const unitPrices = eligibleLines
      .flatMap((l) => Array.from({ length: l.quantity }, () => l.unitPrice))
      .sort((a, b) => b - a);
    cappedEligibleSubtotal = roundMoney(
      unitPrices
        .slice(0, promotion.maxEligibleQuantity)
        .reduce((s, p) => s + p, 0)
    );
  }

  const isPercentageMode = Boolean(promotion.targetingConfig?.percentageMode);

  switch (promotion.discountType) {
    case CouponDiscountType.PERCENTAGE: {
      discountAmount = (cappedEligibleSubtotal * promotion.discountValue) / 100;
      break;
    }

    case CouponDiscountType.FIXED: {
      discountAmount = Math.min(cappedEligibleSubtotal, promotion.discountValue);
      break;
    }

    case CouponDiscountType.FREE_SHIPPING: {
      shippingDiscountAmount = roundMoney(shippingFee);
      discountAmount = 0;
      break;
    }

    case CouponDiscountType.BUY_X_GET_Y: {
      const buyX = promotion.buyQuantity ?? 2;
      const getY = promotion.getQuantity ?? 1;
      const groupSize = buyX + getY;
      if (groupSize > 0 && eligibleQuantity >= groupSize) {
        const freeItemsCount = Math.floor(eligibleQuantity / groupSize) * getY;
        const unitPricesAsc = eligibleLines
          .flatMap((l) => Array.from({ length: l.quantity }, () => l.unitPrice))
          .sort((a, b) => a - b);
        discountAmount = unitPricesAsc
          .slice(0, freeItemsCount)
          .reduce((sum, price) => sum + price, 0);
      }
      break;
    }

    case CouponDiscountType.CATEGORY:
    case CouponDiscountType.PRODUCT:
    case CouponDiscountType.FIRST_ORDER:
    case CouponDiscountType.MIN_CART_VALUE:
    case CouponDiscountType.CUSTOMER_SPECIFIC: {
      if (isPercentageMode || promotion.discountType === CouponDiscountType.CATEGORY) {
        discountAmount =
          promotion.discountValue <= 90
            ? (cappedEligibleSubtotal * promotion.discountValue) / 100
            : Math.min(cappedEligibleSubtotal, promotion.discountValue);
      } else {
        discountAmount = Math.min(cappedEligibleSubtotal, promotion.discountValue);
      }
      break;
    }

    case CouponDiscountType.BUNDLE: {
      discountAmount = Math.min(cappedEligibleSubtotal, promotion.discountValue);
      break;
    }

    default: {
      discountAmount = 0;
    }
  }

  if (
    promotion.maxDiscountAmount !== null &&
    promotion.maxDiscountAmount > 0 &&
    discountAmount > promotion.maxDiscountAmount
  ) {
    discountAmount = promotion.maxDiscountAmount;
  }

  discountAmount = roundMoney(Math.min(cartSubtotal, discountAmount));

  return {
    promotionId: promotion.id,
    code: promotion.code,
    name: promotion.name || promotion.code,
    promotionType: promotion.promotionType,
    discountType: promotion.discountType,
    discountValue: promotion.discountValue,
    discountAmount,
    shippingDiscountAmount,
    eligibleSubtotal,
    eligibleQuantity,
    description: promotion.description,
  };
}

/**
 * Resolve stacking & priority rules across candidate computed promotions.
 * Initial TOYQUE default: at most ONE coupon per order, unless explicitly marked stackable.
 */
export function resolveStackingAndPriority(params: {
  candidates: Array<{
    promotion: DiscountablePromotion;
    result: ComputedDiscountResult;
  }>;
  cartSubtotal: number;
  shippingFee: number;
  allowMultipleCoupons?: boolean;
}): {
  applied: ComputedDiscountResult[];
  totalItemDiscount: number;
  totalShippingDiscount: number;
} {
  const {
    candidates,
    cartSubtotal,
    shippingFee,
    allowMultipleCoupons = false,
  } = params;

  const valid = candidates
    .filter(
      (c) => c.result.discountAmount > 0 || c.result.shippingDiscountAmount > 0
    )
    .sort((a, b) => {
      if (b.promotion.priority !== a.promotion.priority) {
        return b.promotion.priority - a.promotion.priority;
      }
      const valA = a.result.discountAmount + a.result.shippingDiscountAmount;
      const valB = b.result.discountAmount + b.result.shippingDiscountAmount;
      return valB - valA;
    });

  if (valid.length === 0) {
    return { applied: [], totalItemDiscount: 0, totalShippingDiscount: 0 };
  }

  const exclusive = valid.find((v) => v.promotion.isExclusive);
  if (exclusive) {
    return {
      applied: [exclusive.result],
      totalItemDiscount: exclusive.result.discountAmount,
      totalShippingDiscount: exclusive.result.shippingDiscountAmount,
    };
  }

  const applied: ComputedDiscountResult[] = [];
  let appliedCouponCount = 0;
  let totalItemDiscount = 0;
  let totalShippingDiscount = 0;

  for (const item of valid) {
    const isCoupon = item.promotion.promotionType === PromotionType.COUPON;
    const isAuto = item.promotion.promotionType === PromotionType.AUTOMATIC;

    if (applied.length === 0) {
      applied.push(item.result);
      if (isCoupon) appliedCouponCount += 1;
      totalItemDiscount += item.result.discountAmount;
      totalShippingDiscount += item.result.shippingDiscountAmount;
      if (!item.promotion.isStackable && !isAuto) {
        // Check if an automatic promotion is allowed with this coupon
        if (!item.promotion.targetingConfig?.allowWithAutomatic) {
          break;
        }
      }
      continue;
    }

    if (isCoupon && !allowMultipleCoupons && appliedCouponCount >= 1) {
      continue;
    }

    if (!item.promotion.isStackable && !(isAuto && applied.length === 1)) {
      continue;
    }

    const remainingItemBase = Math.max(0, cartSubtotal - totalItemDiscount);
    const remainingShipBase = Math.max(0, shippingFee - totalShippingDiscount);
    const cappedItem = roundMoney(
      Math.min(remainingItemBase, item.result.discountAmount)
    );
    const cappedShip = roundMoney(
      Math.min(remainingShipBase, item.result.shippingDiscountAmount)
    );

    if (cappedItem > 0 || cappedShip > 0) {
      applied.push({
        ...item.result,
        discountAmount: cappedItem,
        shippingDiscountAmount: cappedShip,
      });
      if (isCoupon) appliedCouponCount += 1;
      totalItemDiscount = roundMoney(totalItemDiscount + cappedItem);
      totalShippingDiscount = roundMoney(totalShippingDiscount + cappedShip);
    }
  }

  return {
    applied,
    totalItemDiscount: roundMoney(totalItemDiscount),
    totalShippingDiscount: roundMoney(totalShippingDiscount),
  };
}
