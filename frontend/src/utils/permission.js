/**
 * Permissions Matrix for Shewa Supermarket
 * Defines exact capabilities mapped to user roles.
 */
export const PERMISSIONS = {
  // Page & Feature Permissions
  VIEW_DASHBOARD: ["admin", "manager"],
  USE_POS: ["admin", "manager", "cashier"],
  VIEW_PRODUCTS: ["admin", "manager", "cashier", "customer"],
  MANAGE_PRODUCTS: ["admin", "manager"], // Add, Edit, Delete
  VIEW_ALL_ORDERS: ["admin", "manager", "cashier"],
  VIEW_MY_ORDERS: ["customer", "admin", "manager", "cashier"],
  UPDATE_ORDER_STATUS: ["admin", "manager", "cashier"],
  MANAGE_CUSTOMERS: ["admin", "manager"],
  DELETE_CUSTOMERS: ["admin", "manager"],
  MANAGE_INVENTORY: ["admin", "manager"],
  VIEW_REPORTS: ["admin", "manager"],
  MANAGE_USERS: ["admin", "manager"],
  DELETE_USERS: ["admin"],
  MANAGE_SETTINGS: ["admin"],
};

/**
 * Check if a role possesses a given permission
 * @param {string} role - The user's role (e.g. 'admin', 'manager', 'cashier', 'customer')
 * @param {string} permissionKey - Key from PERMISSIONS
 * @returns {boolean}
 */
export const hasPermission = (role, permissionKey) => {
  if (!role || !permissionKey) return false;
  const allowed = PERMISSIONS[permissionKey];
  if (!allowed) return false;
  return allowed.includes(role.toLowerCase());
};

/**
 * Check if an actor role can manage a target user role
 * Manager CANNOT manage Admin users!
 * @param {string} actorRole - Logged-in user's role
 * @param {string} targetRole - Target user's role
 * @returns {boolean}
 */
export const canManageUserRole = (actorRole, targetRole) => {
  const actor = (actorRole || "").toLowerCase();
  const target = (targetRole || "").toLowerCase();

  if (actor === "admin") return true;
  if (actor === "manager") {
    // Manager cannot manage Admin
    return target !== "admin";
  }
  return false;
};

/**
 * Role Metadata (Label, Icon, Color, Badge Background)
 */
export const getRoleMeta = (role) => {
  switch ((role || "").toLowerCase()) {
    case "admin":
      return { label: "ዋና አስተዳዳሪ (Admin)", icon: "👑", color: "#d97706", badgeBg: "#fef3c7" };
    case "manager":
      return { label: "ስራ አስኪያጅ (Manager)", icon: "👔", color: "#0284c7", badgeBg: "#e0f2fe" };
    case "cashier":
      return { label: "ገንዘብ ተቀባይ (Cashier)", icon: "🛒", color: "#16a34a", badgeBg: "#dcfce7" };
    case "customer":
    default:
      return { label: "ደንበኛ (Customer)", icon: "🛍️", color: "#9333ea", badgeBg: "#f3e8ff" };
  }
};

export default {
  PERMISSIONS,
  hasPermission,
  canManageUserRole,
  getRoleMeta,
};

