"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import type { ProductWithCategory } from "@/lib/types/domain";

export function ProductsTable({ data }: { data: ProductWithCategory[] }) {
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
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(p) => p.id}
      emptyTitle="No products found"
      emptyDescription="Try adjusting your search or filters, or create a new product."
    />
  );
}
