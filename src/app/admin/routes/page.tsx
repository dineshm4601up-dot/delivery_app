import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { RouteFilters } from "@/components/routes/RouteFilters";
import { Button } from "@/components/ui/button";
import { getRoutes } from "@/lib/queries/routes";
import type { RouteListItem } from "@/lib/types/domain";
import type { ActiveStatusValue } from "@/lib/constants";

export default async function RoutesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as ActiveStatusValue | "ALL" | undefined) ?? "ALL";

  const routes = await getRoutes({ search: params.search, status });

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
    <div className="space-y-6">
      <PageHeader
        title="Routes"
        description="Manage delivery routes, customer sequence and agent assignment."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/routes/new">
              <Plus className="size-4" />
              New Route
            </Link>
          </Button>
        }
      />

      <RouteFilters />

      <DataTable
        columns={columns}
        data={routes}
        keyExtractor={(r) => r.id}
        emptyTitle="No routes found"
        emptyDescription="Try adjusting your search or filters, or create a new route."
      />
    </div>
  );
}
