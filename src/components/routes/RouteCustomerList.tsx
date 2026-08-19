"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowUp, ArrowDown, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { AddRouteCustomerDialog } from "@/components/routes/AddRouteCustomerDialog";
import { moveRouteCustomer, removeRouteCustomer } from "@/lib/actions/routes";
import type { Customer, RouteStop } from "@/lib/types/domain";

export function RouteCustomerList({
  routeId,
  stops,
  candidates,
}: {
  routeId: string;
  stops: RouteStop[];
  candidates: Pick<Customer, "id" | "customer_code" | "customer_name">[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleMove = (routeCustomerId: string, direction: "up" | "down") => {
    startTransition(async () => {
      const result = await moveRouteCustomer(routeCustomerId, direction, routeId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  };

  const handleRemove = (routeCustomerId: string) => {
    startTransition(async () => {
      const result = await removeRouteCustomer(routeCustomerId, routeId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Customer removed from route");
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-sm font-medium">Customer Sequence</CardTitle>
        <AddRouteCustomerDialog routeId={routeId} candidates={candidates} />
      </CardHeader>
      <CardContent>
        {stops.length === 0 ? (
          <EmptyState title="No customers on this route yet" description="Add a customer to get started." />
        ) : (
          <ol className="divide-y rounded-lg border">
            {stops.map((stop, index) => (
              <li key={stop.id} className="flex items-center gap-3 p-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                  {stop.sequence_number}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{stop.customer.customer_name}</p>
                  <p className="truncate text-xs text-muted-foreground">{stop.customer.customer_code}</p>
                </div>
                <StatusBadge status={stop.customer.status} />
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={index === 0 || isPending}
                    onClick={() => handleMove(stop.id, "up")}
                    aria-label="Move up"
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={index === stops.length - 1 || isPending}
                    onClick={() => handleMove(stop.id, "down")}
                    aria-label="Move down"
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isPending}
                    onClick={() => handleRemove(stop.id)}
                    aria-label="Remove from route"
                  >
                    <X className="size-4 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
