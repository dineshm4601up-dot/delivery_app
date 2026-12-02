"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { confirmOrder, cancelOrder } from "@/lib/actions/orders";
import { generateParcels } from "@/lib/actions/parcels";
import type { OrderStatus } from "@/lib/types/database.types";

export function OrderStatusActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await confirmOrder(orderId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Order confirmed");
      router.refresh();
    });
  };

  const handleGenerateParcels = () => {
    startTransition(async () => {
      const result = await generateParcels(orderId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Parcels generated");
      router.refresh();
    });
  };

  const handleCancel = async () => {
    const result = await cancelOrder(orderId);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Order cancelled");
    router.refresh();
  };

  if (status !== "DRAFT" && status !== "CONFIRMED") return null;

  return (
    <div className="flex items-center gap-2">
      {status === "DRAFT" ? (
        <Button type="button" size="sm" disabled={isPending} onClick={handleConfirm}>
          Confirm Order
        </Button>
      ) : null}
      {status === "CONFIRMED" ? (
        <Button type="button" size="sm" disabled={isPending} onClick={handleGenerateParcels}>
          Generate Parcels
        </Button>
      ) : null}
      <ConfirmDialog
        trigger={
          <Button type="button" variant="outline" size="sm" disabled={isPending}>
            Cancel Order
          </Button>
        }
        title="Cancel this order?"
        description="This cannot be undone."
        confirmLabel="Cancel order"
        destructive
        onConfirm={handleCancel}
      />
    </div>
  );
}
