import { UserRole } from "@prisma/client";

/**
 * All available permissions in Toyque.
 * Format: "module.action"
 */
export const PERMISSIONS = {
  // Customers
  CUSTOMERS_VIEW: "customers.view",
  CUSTOMERS_CREATE: "customers.create",
  CUSTOMERS_EDIT: "customers.edit",
  CUSTOMERS_DELETE: "customers.delete",
  CUSTOMERS_EXPORT: "customers.export",

  // Orders & Packing
  ORDERS_VIEW: "orders.view",
  ORDERS_CREATE: "orders.create",
  ORDERS_EDIT: "orders.edit",
  ORDERS_CANCEL: "orders.cancel",
  ORDERS_STATUS: "orders.status",
  ORDERS_PACK: "orders.pack",
  ORDERS_DISPATCH: "orders.dispatch",

  // Products & Categories
  PRODUCTS_VIEW: "products.view",
  PRODUCTS_CREATE: "products.create",
  PRODUCTS_EDIT: "products.edit",
  PRODUCTS_DELETE: "products.delete",

  // Inventory & Barcodes
  INVENTORY_VIEW: "inventory.view",
  INVENTORY_EDIT: "inventory.edit",
  INVENTORY_TRANSACTIONS: "inventory.transactions",
  INVENTORY_BARCODES: "inventory.barcodes",

  // Returns & Inspections
  RETURNS_VIEW: "returns.view",
  RETURNS_PROCESS: "returns.process",

  // In-Store POS
  POS_ACCESS: "pos.access",

  // Payments & Refunds
  PAYMENTS_VIEW: "payments.view",
  PAYMENTS_CREATE: "payments.create",
  PAYMENTS_REFUND: "payments.refund",

  // Financial Reports
  REPORTS_VIEW: "reports.view",
  REPORTS_EXPORT: "reports.export",

  // Staff & Settings
  STAFF_VIEW: "staff.view",
  STAFF_MANAGE: "staff.manage",
  SETTINGS_VIEW: "settings.view",
  SETTINGS_MANAGE: "settings.manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * Default permissions per role in Toyque:
 * - OWNER: All permissions.
 * - ADMIN: Operations, inventory, catalog, returns, orders, reports.
 * - STAFF: Daily operations (orders, packing, returns check-in, pos, basic catalog/inventory view).
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, PermissionCode[]> = {
  OWNER: Object.values(PERMISSIONS),

  ADMIN: Object.values(PERMISSIONS).filter(
    (p) =>
      ![
        "settings.manage",
        "staff.manage",
        "payments.refund",
        "reports.view",
        "reports.export",
        "customers.export",
      ].includes(p)
  ),

  STAFF: [
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.CUSTOMERS_CREATE,
    PERMISSIONS.CUSTOMERS_EDIT,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_CREATE,
    PERMISSIONS.ORDERS_STATUS,
    PERMISSIONS.ORDERS_PACK,
    PERMISSIONS.ORDERS_DISPATCH,
    PERMISSIONS.PRODUCTS_VIEW,
    PERMISSIONS.INVENTORY_VIEW,
    PERMISSIONS.INVENTORY_BARCODES,
    PERMISSIONS.RETURNS_VIEW,
    PERMISSIONS.RETURNS_PROCESS,
    PERMISSIONS.POS_ACCESS,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.PAYMENTS_CREATE,
  ],

  CUSTOMER: [],
};

export function hasPermission(
  role: UserRole,
  permission: PermissionCode,
  customPermissions?: PermissionCode[]
): boolean {
  if (role === "OWNER") return true;
  if (customPermissions && customPermissions.includes(permission)) return true;
  const rolePerms = DEFAULT_ROLE_PERMISSIONS[role] || [];
  return rolePerms.includes(permission);
}
