"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { formatCurrency } from "@/lib/utils";
import type { CustomerWithAddress } from "@/lib/types/domain";

export function CustomersTable({ data }: { data: CustomerWithAddress[] }) {
  const columns: DataTableColumn<CustomerWithAddress>[] = [
    {
      key: "code",
      header: "Code",
      cell: (c) => <span className="font-mono text-xs text-muted-foreground">{c.customer_code}</span>,
    },
    {
      key: "name",
      header: "Name",
      cell: (c) => (
        <Link href={`/admin/customers/${c.id}`} className="font-medium hover:underline">
          {c.customer_name}
        </Link>
      ),
    },
    { key: "phone", header: "Phone", cell: (c) => c.phone || "-" },
    {
      key: "location",
      header: "Area / City",
      cell: (c) =>
        [c.primary_address?.area, c.primary_address?.city].filter(Boolean).join(", ") || "-",
    },
    {
      key: "credit_limit",
      header: "Credit Limit",
      cell: (c) => formatCurrency(c.credit_limit),
      className: "text-right",
    },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(c) => c.id}
      emptyTitle="No customers found"
      emptyDescription="Try adjusting your search or filters, or create a new customer."
    />
  );
}
