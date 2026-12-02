import type {
  OrderStatus,
  DeliveryPriority,
  DeliveryStatus,
  ParcelStatus,
  DeliveryFailureReason,
  QuantityVarianceReason,
} from "@/lib/types/database.types";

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
  adminOrders: "/admin/orders",
  adminDeliveries: "/admin/deliveries",
  agentRoute: "/agent/route",
} as const;

export type BadgeTone = "neutral" | "info" | "warning" | "success" | "danger";

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  CONFIRMED: { label: "Confirmed", tone: "info" },
  PREPARING: { label: "Preparing", tone: "info" },
  READY_FOR_DISPATCH: { label: "Ready for Dispatch", tone: "info" },
  DISPATCHED: { label: "Dispatched", tone: "info" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", tone: "warning" },
  DELIVERED: { label: "Delivered", tone: "success" },
  PARTIALLY_DELIVERED: { label: "Partially Delivered", tone: "warning" },
  FAILED: { label: "Failed", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  RETURNED: { label: "Returned", tone: "danger" },
};

/** Statuses Phase 1 actually transitions through (see README Part 2 scope note). */
export const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "DRAFT",
  "CONFIRMED",
  "DISPATCHED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "PARTIALLY_DELIVERED",
  "FAILED",
  "CANCELLED",
];

export const DELIVERY_STATUS_META: Record<DeliveryStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Pending", tone: "neutral" },
  ASSIGNED: { label: "Assigned", tone: "info" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", tone: "warning" },
  DELIVERED: { label: "Delivered", tone: "success" },
  PARTIALLY_DELIVERED: { label: "Partially Delivered", tone: "warning" },
  FAILED: { label: "Failed", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
};

export const PARCEL_STATUS_META: Record<ParcelStatus, { label: string; tone: BadgeTone }> = {
  CREATED: { label: "Created", tone: "neutral" },
  PACKED: { label: "Packed", tone: "info" },
  DISPATCHED: { label: "Dispatched", tone: "info" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", tone: "warning" },
  DELIVERED: { label: "Delivered", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  RETURNED: { label: "Returned", tone: "danger" },
};

export const DELIVERY_PRIORITY_OPTIONS: DeliveryPriority[] = ["LOW", "MEDIUM", "HIGH"];

export const DELIVERY_FAILURE_REASON_META: Record<DeliveryFailureReason, string> = {
  CUSTOMER_NOT_AVAILABLE: "Customer Not Available",
  WRONG_ADDRESS: "Wrong Address",
  CUSTOMER_REFUSED: "Customer Refused",
  VEHICLE_ISSUE: "Vehicle Issue",
  PRODUCT_DAMAGED: "Product Damaged",
  INSUFFICIENT_QUANTITY: "Insufficient Quantity",
  OTHER: "Other",
};

export const QUANTITY_VARIANCE_REASON_META: Record<QuantityVarianceReason, string> = {
  SHORT_STOCK: "Short Stock",
  DAMAGED: "Damaged",
  CUSTOMER_REJECTED: "Customer Rejected",
  INCORRECT_ITEM: "Incorrect Item",
  OTHER: "Other",
};
