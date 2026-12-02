import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { DeliveryAssignForm } from "@/components/deliveries/DeliveryAssignForm";
import { ParcelList } from "@/components/orders/ParcelList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDeliveryById } from "@/lib/queries/deliveries";
import { getRoutes } from "@/lib/queries/routes";
import { DELIVERY_STATUS_META, DELIVERY_FAILURE_REASON_META } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default async function DeliveryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const delivery = await getDeliveryById(id);
  if (!delivery) notFound();

  const routes = await getRoutes({ status: "ACTIVE" });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Delivery for ${delivery.order.order_number}`}
        description={`${delivery.order.customer.customer_name} (${delivery.order.customer.customer_code})`}
        actions={
          <div className="flex items-center gap-2">
            <WorkflowBadge
              label={DELIVERY_STATUS_META[delivery.status].label}
              tone={DELIVERY_STATUS_META[delivery.status].tone}
            />
            <Link href={`/admin/orders/${delivery.order.id}`} className="text-sm text-muted-foreground hover:underline">
              View order
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DeliveryAssignForm delivery={delivery} routes={routes} />

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Delivery Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Customer: </span>
              {delivery.order.customer.customer_name}
              {delivery.order.customer.phone ? ` · ${delivery.order.customer.phone}` : ""}
            </p>
            <p>
              <span className="text-muted-foreground">Assigned Agent: </span>
              {delivery.active_agent?.full_name ?? "Unassigned"}
            </p>
            <p>
              <span className="text-muted-foreground">Scheduled: </span>
              {formatDate(delivery.scheduled_date)}
            </p>
          </CardContent>
        </Card>
      </div>

      <ParcelList parcels={delivery.parcels} />

      {delivery.attempts.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Delivery Attempts</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {delivery.attempts.map((attempt) => (
                <li key={attempt.id} className="space-y-1 py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Attempt {attempt.attempt_number}</span>
                    <span className="text-muted-foreground">{attempt.result ?? "In progress"}</span>
                  </div>
                  {attempt.failure_reason ? (
                    <p className="text-muted-foreground">
                      Reason: {DELIVERY_FAILURE_REASON_META[attempt.failure_reason]}
                      {attempt.failure_note ? ` — ${attempt.failure_note}` : ""}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
