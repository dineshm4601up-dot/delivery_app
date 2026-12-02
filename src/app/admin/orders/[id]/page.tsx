import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { OrderForm } from "@/components/orders/OrderForm";
import { OrderStatusActions } from "@/components/orders/OrderStatusActions";
import { ParcelList } from "@/components/orders/ParcelList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getOrderById } from "@/lib/queries/orders";
import { getParcelsForDelivery } from "@/lib/queries/parcels";
import { getActiveCustomers } from "@/lib/queries/customers";
import { getActiveProducts } from "@/lib/queries/products";
import { ORDER_STATUS_META } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  const isDraft = order.status === "DRAFT";

  const [customers, products, parcels] = await Promise.all([
    isDraft ? getActiveCustomers() : Promise.resolve([]),
    isDraft ? getActiveProducts() : Promise.resolve([]),
    order.delivery ? getParcelsForDelivery(order.delivery.id) : Promise.resolve([]),
  ]);

  const total = order.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={order.order_number}
        description={`${order.customer.customer_name} (${order.customer.customer_code})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <WorkflowBadge label={ORDER_STATUS_META[order.status].label} tone={ORDER_STATUS_META[order.status].tone} />
            <OrderStatusActions orderId={order.id} status={order.status} />
            {order.delivery ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/deliveries/${order.delivery.id}`}>View Delivery</Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {isDraft ? (
        <OrderForm order={order} customers={customers} products={products} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Order Items</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2 text-sm">
                  <span>
                    {item.product.product_name} &times; {item.quantity} {item.product.unit}
                  </span>
                  <span className="text-muted-foreground">{formatCurrency(item.quantity * item.unit_price)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-end border-t pt-3 text-sm font-medium">Total: {formatCurrency(total)}</div>
            {order.remarks ? <p className="mt-3 text-sm text-muted-foreground">Remarks: {order.remarks}</p> : null}
          </CardContent>
        </Card>
      )}

      <ParcelList parcels={parcels} />
    </div>
  );
}
