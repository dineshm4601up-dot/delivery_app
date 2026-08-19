import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { CustomerStatusToggle } from "@/components/customers/CustomerStatusToggle";
import { getCustomerById } from "@/lib/queries/customers";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomerById(id);

  if (!customer) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={customer.customer_name}
        description={`Customer code ${customer.customer_code}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={customer.status} />
            <CustomerStatusToggle id={customer.id} status={customer.status} />
          </div>
        }
      />
      <CustomerForm customer={customer} />
    </div>
  );
}
