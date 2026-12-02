"use client";

import Link from "next/link";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { ORDER_STATUS_META } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { OrderListItem } from "@/lib/types/domain";

export function OrdersTable({ data }: { data: OrderListItem[] }) {
  const columns: DataTableColumn<OrderListItem>[] = [
    {
      key: "order_number",
      header: "Order",
      cell: (o) => (
        <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs font-medium hover:underline">
          {o.order_number}
        </Link>
      ),
    },
    { key: "customer", header: "Customer", cell: (o) => o.customer.customer_name },
    { key: "items", header: "Items", cell: (o) => o.item_count, className: "text-right" },
    { key: "created_at", header: "Created", cell: (o) => formatDate(o.created_at) },
    {
      key: "status",
      header: "Status",
      cell: (o) => <WorkflowBadge label={ORDER_STATUS_META[o.status].label} tone={ORDER_STATUS_META[o.status].tone} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(o) => o.id}
      emptyTitle="No orders found"
      emptyDescription="Try adjusting your search or filters, or create a new order."
    />
  );
}
