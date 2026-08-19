import { PageHeader } from "@/components/shared/PageHeader";
import { CustomerForm } from "@/components/customers/CustomerForm";

export default function NewCustomerPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="New Customer" description="Create a new customer record." />
      <CustomerForm />
    </div>
  );
}
