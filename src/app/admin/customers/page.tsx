import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { CustomersTable } from "@/components/customers/CustomersTable";
import { CustomerFilters } from "@/components/customers/CustomerFilters";
import { Button } from "@/components/ui/button";
import { getCustomers } from "@/lib/queries/customers";
import type { ActiveStatusValue } from "@/lib/constants";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; area?: string; city?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as ActiveStatusValue | "ALL" | undefined) ?? "ALL";

  const customers = await getCustomers({
    search: params.search,
    status,
    area: params.area,
    city: params.city,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage customer master data and addresses."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/customers/new">
              <Plus className="size-4" />
              New Customer
            </Link>
          </Button>
        }
      />

      <CustomerFilters />

      <CustomersTable data={customers} />
    </div>
  );
}
