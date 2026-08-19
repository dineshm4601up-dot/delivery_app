import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { CustomerFilters } from "@/components/customers/CustomerFilters";
import { Button } from "@/components/ui/button";
import { getCustomers } from "@/lib/queries/customers";
import { formatCurrency } from "@/lib/utils";
import type { CustomerWithAddress } from "@/lib/types/domain";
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

      <DataTable
        columns={columns}
        data={customers}
        keyExtractor={(c) => c.id}
        emptyTitle="No customers found"
        emptyDescription="Try adjusting your search or filters, or create a new customer."
      />
    </div>
  );
}
