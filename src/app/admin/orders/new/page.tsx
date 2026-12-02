import { PageHeader } from "@/components/shared/PageHeader";
import { OrderForm } from "@/components/orders/OrderForm";
import { getActiveCustomers } from "@/lib/queries/customers";
import { getActiveProducts } from "@/lib/queries/products";

export default async function NewOrderPage() {
  const [customers, products] = await Promise.all([getActiveCustomers(), getActiveProducts()]);

  return (
    <div className="space-y-6">
      <PageHeader title="New Order" description="Create an order for a customer." />
      <OrderForm customers={customers} products={products} />
    </div>
  );
}
