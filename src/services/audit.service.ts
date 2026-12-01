export interface LogAuditParams {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  // Ruha Aura structured audit log
  console.log(`[AUDIT] ${params.action.toUpperCase()} ${params.entityType} (ID: ${params.entityId || "N/A"}) by User: ${params.userId || "system"}`);
}
