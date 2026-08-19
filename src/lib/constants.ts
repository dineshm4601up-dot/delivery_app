export const ROLES = {
  ADMIN: "ADMIN",
  AGENT: "AGENT",
} as const;

export type RoleValue = (typeof ROLES)[keyof typeof ROLES];

export const ACTIVE_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;

export type ActiveStatusValue = (typeof ACTIVE_STATUS)[keyof typeof ACTIVE_STATUS];

export const APP_ROUTES = {
  login: "/login",
  forgotPassword: "/forgot-password",
  adminDashboard: "/admin/dashboard",
  adminCustomers: "/admin/customers",
  adminProducts: "/admin/products",
  adminAgents: "/admin/agents",
  adminRoutes: "/admin/routes",
  agentRoute: "/agent/route",
} as const;
