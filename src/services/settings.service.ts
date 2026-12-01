import { prisma } from "@/lib/prisma";
import { logAudit } from "./audit.service";

/**
 * Ruha Aura Business Settings Service
 */

export interface AuditLogFilterInput {
  entityType?: string;
  userId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getBusinessSettings(): Promise<Record<string, string>> {
  const settingsList = await prisma.businessSetting.findMany({
    orderBy: { key: "asc" },
  });

  const settingsMap: Record<string, string> = {
    store_name: "Ruha Aura",
    store_tagline: "Children's Toys, Hair Accessories & Jewellery",
    phone: "+91 98765 43210",
    email: "hello@ruhaaura.com",
    free_shipping_threshold: "999",
    flat_shipping_rate: "50",
    currency_symbol: "₹",
    order_prefix: "RA",
    cod_enabled: "true",
  };

  settingsList.forEach((s) => {
    settingsMap[s.key] = s.value;
  });

  return settingsMap;
}

export async function updateBusinessSettings(
  settings: Record<string, string>,
  actorId: string
): Promise<boolean> {
  return await prisma.$transaction(async (tx) => {
    for (const [key, value] of Object.entries(settings)) {
      await tx.businessSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }

    await logAudit({
      userId: actorId,
      action: "update",
      entityType: "settings",
      entityId: "business_settings",
      newValue: settings,
    });

    return true;
  });
}

export async function getAuditLogs(_input: AuditLogFilterInput = {}) {
  // Ruha Aura uses structured logging for settings audit
  return {
    items: [],
    total: 0,
    page: 1,
    pageSize: 30,
    totalPages: 0,
  };
}
