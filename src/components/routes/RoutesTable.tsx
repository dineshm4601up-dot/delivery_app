"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import type { RouteListItem } from "@/lib/types/domain";

export function RoutesTable({ data }: { data: RouteListItem[] }) {
  const columns: DataTableColumn<RouteListItem>[] = [
    {
      key: "name",
      header: "Route",
      cell: (r) => (
        <Link href={`/admin/routes/${r.id}`} className="font-medium hover:underline">
          {r.route_name}
        </Link>
      ),
    },
    { key: "customers", header: "Customers", cell: (r) => r.customer_count },
    { key: "agent", header: "Assigned Agent", cell: (r) => r.active_agent?.full_name ?? "Unassigned" },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(r) => r.id}
      emptyTitle="No routes found"
      emptyDescription="Try adjusting your search or filters, or create a new route."
    />
  );
}
