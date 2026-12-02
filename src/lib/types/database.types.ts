/**
 * Hand-written to match supabase/migrations/0002_schema.sql. If the schema
 * changes, update this file (or regenerate with `supabase gen types
 * typescript` once the project is linked) so it stays the source of truth
 * for every Supabase client in the app.
 *
 * Every table needs a `Relationships` field (even if empty) - @supabase/
 * postgrest-js's GenericTable type requires it, and omitting it silently
 * collapses every Row/Insert/Update to `never` throughout the app.
 */

export type Role = "ADMIN" | "AGENT";
export type ActiveStatus = "ACTIVE" | "INACTIVE";

export type OrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "PREPARING"
  | "READY_FOR_DISPATCH"
  | "DISPATCHED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "PARTIALLY_DELIVERED"
  | "FAILED"
  | "CANCELLED"
  | "RETURNED";
export type DeliveryPriority = "LOW" | "MEDIUM" | "HIGH";
export type DeliveryStatus =
  | "PENDING"
  | "ASSIGNED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "PARTIALLY_DELIVERED"
  | "FAILED"
  | "CANCELLED";
export type ParcelStatus = "CREATED" | "PACKED" | "DISPATCHED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "FAILED" | "RETURNED";
export type DeliveryAttemptResult = "DELIVERED" | "PARTIALLY_DELIVERED" | "FAILED";
export type DeliveryFailureReason =
  | "CUSTOMER_NOT_AVAILABLE"
  | "WRONG_ADDRESS"
  | "CUSTOMER_REFUSED"
  | "VEHICLE_ISSUE"
  | "PRODUCT_DAMAGED"
  | "INSUFFICIENT_QUANTITY"
  | "OTHER";
export type QuantityVarianceReason = "SHORT_STOCK" | "DAMAGED" | "CUSTOMER_REJECTED" | "INCORRECT_ITEM" | "OTHER";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: Role;
          full_name: string;
          phone: string | null;
          employee_code: string | null;
          status: ActiveStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: Role;
          full_name: string;
          phone?: string | null;
          employee_code?: string | null;
          status?: ActiveStatus;
        };
        Update: Partial<{
          role: Role;
          full_name: string;
          phone: string | null;
          employee_code: string | null;
          status: ActiveStatus;
        }>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          customer_code: string;
          customer_name: string;
          phone: string | null;
          credit_limit: number;
          opening_balance: number;
          status: ActiveStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_code: string;
          customer_name: string;
          phone?: string | null;
          credit_limit?: number;
          opening_balance?: number;
          status?: ActiveStatus;
        };
        Update: Partial<{
          customer_code: string;
          customer_name: string;
          phone: string | null;
          credit_limit: number;
          opening_balance: number;
          status: ActiveStatus;
        }>;
        Relationships: [];
      };
      customer_addresses: {
        Row: {
          id: string;
          customer_id: string;
          address_line: string;
          area: string | null;
          city: string | null;
          latitude: number | null;
          longitude: number | null;
          is_primary: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          address_line: string;
          area?: string | null;
          city?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          is_primary?: boolean;
        };
        Update: Partial<{
          address_line: string;
          area: string | null;
          city: string | null;
          latitude: number | null;
          longitude: number | null;
          is_primary: boolean;
        }>;
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      product_categories: {
        Row: {
          id: string;
          name: string;
          status: ActiveStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          status?: ActiveStatus;
        };
        Update: Partial<{
          name: string;
          status: ActiveStatus;
        }>;
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          product_code: string;
          product_name: string;
          category_id: string | null;
          unit: string;
          barcode: string | null;
          qr_code: string | null;
          status: ActiveStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_code: string;
          product_name: string;
          category_id?: string | null;
          unit: string;
          barcode?: string | null;
          qr_code?: string | null;
          status?: ActiveStatus;
        };
        Update: Partial<{
          product_code: string;
          product_name: string;
          category_id: string | null;
          unit: string;
          barcode: string | null;
          qr_code: string | null;
          status: ActiveStatus;
        }>;
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "product_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      routes: {
        Row: {
          id: string;
          route_name: string;
          description: string | null;
          status: ActiveStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          route_name: string;
          description?: string | null;
          status?: ActiveStatus;
        };
        Update: Partial<{
          route_name: string;
          description: string | null;
          status: ActiveStatus;
        }>;
        Relationships: [];
      };
      route_customers: {
        Row: {
          id: string;
          route_id: string;
          customer_id: string;
          sequence_number: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          route_id: string;
          customer_id: string;
          sequence_number: number;
        };
        Update: Partial<{
          sequence_number: number;
        }>;
        Relationships: [
          {
            foreignKeyName: "route_customers_route_id_fkey";
            columns: ["route_id"];
            isOneToOne: false;
            referencedRelation: "routes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "route_customers_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_routes: {
        Row: {
          id: string;
          route_id: string;
          agent_id: string;
          status: ActiveStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          route_id: string;
          agent_id: string;
          status?: ActiveStatus;
        };
        Update: Partial<{
          status: ActiveStatus;
        }>;
        Relationships: [
          {
            foreignKeyName: "agent_routes_route_id_fkey";
            columns: ["route_id"];
            isOneToOne: false;
            referencedRelation: "routes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_routes_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          customer_id: string;
          status: OrderStatus;
          remarks: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number?: string;
          customer_id: string;
          status?: OrderStatus;
          remarks?: string | null;
          created_by?: string | null;
        };
        Update: Partial<{
          customer_id: string;
          status: OrderStatus;
          remarks: string | null;
        }>;
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
        };
        Update: Partial<{
          quantity: number;
          unit_price: number;
        }>;
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      deliveries: {
        Row: {
          id: string;
          order_id: string;
          route_id: string | null;
          scheduled_date: string;
          priority: DeliveryPriority;
          sequence_number: number | null;
          instructions: string | null;
          status: DeliveryStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          route_id?: string | null;
          scheduled_date?: string;
          priority?: DeliveryPriority;
          sequence_number?: number | null;
          instructions?: string | null;
          status?: DeliveryStatus;
        };
        Update: Partial<{
          route_id: string | null;
          scheduled_date: string;
          priority: DeliveryPriority;
          sequence_number: number | null;
          instructions: string | null;
          status: DeliveryStatus;
        }>;
        Relationships: [
          {
            foreignKeyName: "deliveries_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: true;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deliveries_route_id_fkey";
            columns: ["route_id"];
            isOneToOne: false;
            referencedRelation: "routes";
            referencedColumns: ["id"];
          },
        ];
      };
      parcels: {
        Row: {
          id: string;
          delivery_id: string;
          parcel_code: string;
          status: ParcelStatus;
          weight_kg: number | null;
          created_at: string;
          dispatched_at: string | null;
          delivered_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          delivery_id: string;
          parcel_code?: string;
          status?: ParcelStatus;
          weight_kg?: number | null;
          dispatched_at?: string | null;
          delivered_at?: string | null;
        };
        Update: Partial<{
          status: ParcelStatus;
          weight_kg: number | null;
          dispatched_at: string | null;
          delivered_at: string | null;
        }>;
        Relationships: [
          {
            foreignKeyName: "parcels_delivery_id_fkey";
            columns: ["delivery_id"];
            isOneToOne: false;
            referencedRelation: "deliveries";
            referencedColumns: ["id"];
          },
        ];
      };
      parcel_items: {
        Row: {
          id: string;
          parcel_id: string;
          order_item_id: string;
          quantity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          parcel_id: string;
          order_item_id: string;
          quantity: number;
        };
        Update: Partial<{
          quantity: number;
        }>;
        Relationships: [
          {
            foreignKeyName: "parcel_items_parcel_id_fkey";
            columns: ["parcel_id"];
            isOneToOne: false;
            referencedRelation: "parcels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "parcel_items_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_attempts: {
        Row: {
          id: string;
          delivery_id: string;
          agent_id: string;
          attempt_number: number;
          result: DeliveryAttemptResult | null;
          started_at: string;
          completed_at: string | null;
          check_in_at: string | null;
          check_in_latitude: number | null;
          check_in_longitude: number | null;
          check_out_at: string | null;
          check_out_latitude: number | null;
          check_out_longitude: number | null;
          failure_reason: DeliveryFailureReason | null;
          failure_note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          delivery_id: string;
          agent_id: string;
          attempt_number?: number;
          result?: DeliveryAttemptResult | null;
          started_at?: string;
          completed_at?: string | null;
          check_in_at?: string | null;
          check_in_latitude?: number | null;
          check_in_longitude?: number | null;
          check_out_at?: string | null;
          check_out_latitude?: number | null;
          check_out_longitude?: number | null;
          failure_reason?: DeliveryFailureReason | null;
          failure_note?: string | null;
        };
        Update: Partial<{
          result: DeliveryAttemptResult | null;
          completed_at: string | null;
          check_in_at: string | null;
          check_in_latitude: number | null;
          check_in_longitude: number | null;
          check_out_at: string | null;
          check_out_latitude: number | null;
          check_out_longitude: number | null;
          failure_reason: DeliveryFailureReason | null;
          failure_note: string | null;
        }>;
        Relationships: [
          {
            foreignKeyName: "delivery_attempts_delivery_id_fkey";
            columns: ["delivery_id"];
            isOneToOne: false;
            referencedRelation: "deliveries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "delivery_attempts_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_attempt_items: {
        Row: {
          id: string;
          delivery_attempt_id: string;
          order_item_id: string;
          expected_quantity: number;
          delivered_quantity: number;
          variance_reason: QuantityVarianceReason | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          delivery_attempt_id: string;
          order_item_id: string;
          expected_quantity: number;
          delivered_quantity?: number;
          variance_reason?: QuantityVarianceReason | null;
        };
        Update: Partial<{
          delivered_quantity: number;
          variance_reason: QuantityVarianceReason | null;
        }>;
        Relationships: [
          {
            foreignKeyName: "delivery_attempt_items_delivery_attempt_id_fkey";
            columns: ["delivery_attempt_id"];
            isOneToOne: false;
            referencedRelation: "delivery_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "delivery_attempt_items_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
        ];
      };
      proof_of_delivery: {
        Row: {
          id: string;
          delivery_attempt_id: string;
          signature_path: string | null;
          photo_path: string | null;
          notes: string | null;
          captured_at: string;
        };
        Insert: {
          id?: string;
          delivery_attempt_id: string;
          signature_path?: string | null;
          photo_path?: string | null;
          notes?: string | null;
          captured_at?: string;
        };
        Update: Partial<{
          signature_path: string | null;
          photo_path: string | null;
          notes: string | null;
        }>;
        Relationships: [
          {
            foreignKeyName: "proof_of_delivery_delivery_attempt_id_fkey";
            columns: ["delivery_attempt_id"];
            isOneToOne: true;
            referencedRelation: "delivery_attempts";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      move_route_customer: {
        Args: {
          p_route_customer_id: string;
          p_direction: "up" | "down";
        };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
