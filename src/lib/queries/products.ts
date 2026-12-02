import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ActiveStatusValue } from "@/lib/constants";
import type { Product, ProductCategory, ProductWithCategory } from "@/lib/types/domain";

export interface ProductListFilters {
  search?: string;
  status?: ActiveStatusValue | "ALL";
  categoryId?: string;
}

type ProductRowWithCategory = Product & {
  product_categories: Pick<ProductCategory, "id" | "name"> | null;
};

function toProductWithCategory(row: ProductRowWithCategory): ProductWithCategory {
  const { product_categories, ...product } = row;
  return { ...product, category: product_categories };
}

export async function getProducts(filters: ProductListFilters = {}): Promise<ProductWithCategory[]> {
  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select("*, product_categories(id, name)")
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") {
    query = query.eq("status", filters.status);
  }
  if (filters.categoryId) {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters.search) {
    query = query.or(
      `product_name.ilike.%${filters.search}%,product_code.ilike.%${filters.search}%,barcode.ilike.%${filters.search}%`
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []).map(toProductWithCategory);
}

export async function getProductById(id: string): Promise<ProductWithCategory | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, product_categories(id, name)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return toProductWithCategory(data);
}

export async function getActiveProducts(): Promise<Pick<Product, "id" | "product_code" | "product_name" | "unit">[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, product_code, product_name, unit")
    .eq("status", "ACTIVE")
    .order("product_name", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getCategories(): Promise<ProductCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}
