import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { ProductFilters } from "@/components/products/ProductFilters";
import { Button } from "@/components/ui/button";
import { getProducts, getCategories } from "@/lib/queries/products";
import type { ProductWithCategory } from "@/lib/types/domain";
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

  const columns: DataTableColumn<ProductWithCategory>[] = [
    {
      key: "code",
      header: "Code",
      cell: (p) => <span className="font-mono text-xs text-muted-foreground">{p.product_code}</span>,
    },
    {
      key: "name",
      header: "Name",
      cell: (p) => (
        <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">
          {p.product_name}
        </Link>
      ),
    },
    { key: "category", header: "Category", cell: (p) => p.category?.name ?? "-" },
    { key: "unit", header: "Unit", cell: (p) => p.unit },
    { key: "barcode", header: "Barcode", cell: (p) => p.barcode || "-" },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
  ];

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

      <DataTable
        columns={columns}
        data={products}
        keyExtractor={(p) => p.id}
        emptyTitle="No products found"
        emptyDescription="Try adjusting your search or filters, or create a new product."
      />
    </div>
  );
}
