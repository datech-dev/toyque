import { prisma } from "@/lib/prisma";
import { OrderChannel } from "@prisma/client";
import {
  calculateRealizedProfit,
  calculateProjectedMargin,
  RealizedProfitSummary,
  ProjectedMarginSummary,
} from "./profitability.service";

export interface ReportFilterInput {
  startDate?: Date;
  endDate?: Date;
  channel?: OrderChannel;
}

export async function getRevenueAnalytics(filters: ReportFilterInput = {}) {
  const { startDate, endDate, channel } = filters;
  const realized = await calculateRealizedProfit(startDate, endDate, channel);
  const projected = await calculateProjectedMargin(channel);

  return {
    realized,
    projected,
  };
}

export async function getChannelBreakdown(startDate?: Date, endDate?: Date) {
  const channels = Object.values(OrderChannel);
  const results: Record<string, RealizedProfitSummary> = {};

  for (const ch of channels) {
    results[ch] = await calculateRealizedProfit(startDate, endDate, ch);
  }

  return results;
}
