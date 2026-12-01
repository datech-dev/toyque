import { prisma } from "@/lib/prisma";
import { OrderChannel, OrderStatus } from "@prisma/client";

export interface RealizedProfitSummary {
  grossSales: number;
  discounts: number;
  shippingPaid: number;
  refundsIssued: number;
  realizedNetRevenue: number;
  cogsDispatched: number;
  cogsRestocked: number;
  effectiveCogs: number;
  marketplaceFees: number;
  shippingFreight: number;
  packagingCosts: number;
  directExpenses: number;
  realizedContributionProfit: number;
  orderCount: number;
}

export interface ProjectedMarginSummary {
  projectedSubtotal: number;
  projectedDiscounts: number;
  expectedCogs: number;
  projectedMargin: number;
  pipelineOrderCount: number;
}

/**
 * Ruha Aura Financial & Profitability Service
 * Grounded strictly in fulfillment movements (dispatched_at IS NOT NULL or cogs_dispatched > 0).
 * Orders with recorded dispatch remain permanently visible in reporting even when
 * transitioning to RETURN_PENDING, RETURNED, or post-dispatch cancellation.
 */

export async function calculateRealizedProfit(
  startDate?: Date,
  endDate?: Date,
  channel?: OrderChannel
): Promise<RealizedProfitSummary> {
  // Query only orders that have achieved physical fulfillment
  const where: any = {
    OR: [
      { dispatchedAt: { not: null } },
      { cogsDispatched: { gt: 0 } },
    ],
  };

  if (channel) {
    where.channel = channel;
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = startDate;
    if (endDate) where.createdAt.lte = endDate;
  }

  const fulfilledOrders = await prisma.order.findMany({
    where,
    include: {
      items: true,
      payments: {
        include: {
          refunds: {
            where: { status: "COMPLETED" },
          },
        },
      },
      returns: {
        include: {
          items: {
            where: { inspectionStatus: "APPROVED" },
          },
        },
      },
    },
  });

  let grossSales = 0;
  let discounts = 0;
  let shippingPaid = 0;
  let refundsIssued = 0;
  let cogsDispatched = 0;
  let cogsRestocked = 0;

  for (const order of fulfilledOrders) {
    grossSales += Number(order.subtotalAmount);
    discounts += Number(order.discountAmount);
    shippingPaid += Number(order.shippingAmount);
    cogsDispatched += Number(order.cogsDispatched);

    // Sum completed refunds
    for (const payment of order.payments) {
      for (const refund of payment.refunds) {
        refundsIssued += Number(refund.amount);
      }
    }

    // Sum COGS of restocked sellable items
    for (const ret of order.returns) {
      for (const item of ret.items) {
        if (item.sellableQuantity > 0) {
          const matchingOrderItem = order.items.find((oi) => oi.id === item.orderItemId);
          const unitCost = matchingOrderItem ? Number(matchingOrderItem.costPriceSnapshot) : 0;
          cogsRestocked += unitCost * item.sellableQuantity;
        }
      }
    }
  }

  const realizedNetRevenue = (grossSales - discounts + shippingPaid) - refundsIssued;
  const effectiveCogs = Math.max(0, cogsDispatched - cogsRestocked);

  // Direct expenses estimation based on channel rates
  let marketplaceFees = 0;
  let shippingFreight = 0;
  const packagingCosts = fulfilledOrders.length * 15; // Estimated ₹15 per packed order

  for (const order of fulfilledOrders) {
    const orderNet = Number(order.totalAmount);
    if (order.channel === OrderChannel.AMAZON_INDIA) {
      marketplaceFees += orderNet * 0.15; // ~15% referral & closing
      shippingFreight += 65; // Average FBA/EasyShip
    } else if (order.channel === OrderChannel.MEESHO) {
      marketplaceFees += orderNet * 0.05; // 5% fee
      shippingFreight += 55;
    } else if (order.channel === OrderChannel.WEBSITE_DIRECT) {
      marketplaceFees += orderNet * 0.02; // 2% Payment gateway charge
      shippingFreight += 50; // Standard courier rate
    } else {
      shippingFreight += 0; // POS counter sale
    }
  }

  const directExpenses = marketplaceFees + shippingFreight + packagingCosts;
  const realizedContributionProfit = realizedNetRevenue - (effectiveCogs + directExpenses);

  return {
    grossSales,
    discounts,
    shippingPaid,
    refundsIssued,
    realizedNetRevenue,
    cogsDispatched,
    cogsRestocked,
    effectiveCogs,
    marketplaceFees,
    shippingFreight,
    packagingCosts,
    directExpenses,
    realizedContributionProfit,
    orderCount: fulfilledOrders.length,
  };
}

/**
 * Calculate projected margin for pending/unfulfilled pipeline orders (CONFIRMED / PACKED).
 * Uses expected variant cost prices, never pre-dispatch effective_cogs.
 */
export async function calculateProjectedMargin(
  channel?: OrderChannel
): Promise<ProjectedMarginSummary> {
  const where: any = {
    status: { in: [OrderStatus.CONFIRMED, OrderStatus.PACKED] },
  };

  if (channel) {
    where.channel = channel;
  }

  const pipelineOrders = await prisma.order.findMany({
    where,
    include: {
      items: true,
    },
  });

  let projectedSubtotal = 0;
  let projectedDiscounts = 0;
  let expectedCogs = 0;

  for (const order of pipelineOrders) {
    projectedSubtotal += Number(order.subtotalAmount);
    projectedDiscounts += Number(order.discountAmount);

    for (const item of order.items) {
      expectedCogs += Number(item.costPriceSnapshot) * item.quantity;
    }
  }

  const projectedMargin = (projectedSubtotal - projectedDiscounts) - expectedCogs;

  return {
    projectedSubtotal,
    projectedDiscounts,
    expectedCogs,
    projectedMargin,
    pipelineOrderCount: pipelineOrders.length,
  };
}

