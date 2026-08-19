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
