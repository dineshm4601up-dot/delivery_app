"use client";

import Link from "next/link";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { DELIVERY_STATUS_META } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { DeliveryListItem } from "@/lib/types/domain";

export function DeliveriesTable({ data }: { data: DeliveryListItem[] }) {
  const columns: DataTableColumn<DeliveryListItem>[] = [
    {
      key: "order",
      header: "Order",
      cell: (d) => (
        <Link href={`/admin/deliveries/${d.id}`} className="font-mono text-xs font-medium hover:underline">
          {d.order.order_number}
        </Link>
      ),
    },
    { key: "customer", header: "Customer", cell: (d) => d.customer.customer_name },
    { key: "route", header: "Route", cell: (d) => d.route?.route_name ?? "-" },
    { key: "agent", header: "Agent", cell: (d) => d.active_agent?.full_name ?? "Unassigned" },
    { key: "date", header: "Scheduled", cell: (d) => formatDate(d.scheduled_date) },
    { key: "parcels", header: "Parcels", cell: (d) => d.parcel_count, className: "text-right" },
    {
      key: "status",
      header: "Status",
      cell: (d) => (
        <WorkflowBadge label={DELIVERY_STATUS_META[d.status].label} tone={DELIVERY_STATUS_META[d.status].tone} />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(d) => d.id}
      emptyTitle="No deliveries found"
      emptyDescription="Generate parcels for a confirmed order to create a delivery."
    />
  );
}
