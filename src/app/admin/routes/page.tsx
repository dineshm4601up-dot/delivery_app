import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { RoutesTable } from "@/components/routes/RoutesTable";
import { RouteFilters } from "@/components/routes/RouteFilters";
import { Button } from "@/components/ui/button";
import { getRoutes } from "@/lib/queries/routes";
import type { ActiveStatusValue } from "@/lib/constants";

export default async function RoutesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as ActiveStatusValue | "ALL" | undefined) ?? "ALL";

  const routes = await getRoutes({ search: params.search, status });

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

      <RoutesTable data={routes} />
    </div>
  );
}
