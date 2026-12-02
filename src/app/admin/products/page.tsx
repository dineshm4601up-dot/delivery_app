import { Plus } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProductsTable } from "@/components/products/ProductsTable";
import { ProductFilters } from "@/components/products/ProductFilters";
import { Button } from "@/components/ui/button";
import { getProducts, getCategories } from "@/lib/queries/products";
import type { ActiveStatusValue } from "@/lib/constants";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; category?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as ActiveStatusValue | "ALL" | undefined) ?? "ALL";

  const [products, categories] = await Promise.all([
    getProducts({ search: params.search, status, categoryId: params.category }),
    getCategories(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage the product catalog and categories."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              New Product
            </Link>
          </Button>
        }
      />

      <ProductFilters categories={categories} />

      <ProductsTable data={products} />
    </div>
  );
}
