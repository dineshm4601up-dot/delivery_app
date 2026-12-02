import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { OrdersTable } from "@/components/orders/OrdersTable";
import { OrderFilters } from "@/components/orders/OrderFilters";
import { Button } from "@/components/ui/button";
import { getOrders } from "@/lib/queries/orders";
import type { OrderStatus } from "@/lib/types/database.types";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as OrderStatus | "ALL" | undefined) ?? "ALL";

  const orders = await getOrders({ search: params.search, status });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description="Create and manage customer orders."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/orders/new">
              <Plus className="size-4" />
              New Order
            </Link>
          </Button>
        }
      />

      <OrderFilters />

      <OrdersTable data={orders} />
    </div>
  );
}
