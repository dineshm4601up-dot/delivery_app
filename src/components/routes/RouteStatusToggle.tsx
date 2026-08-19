"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { setRouteStatus } from "@/lib/actions/routes";
import type { ActiveStatusValue } from "@/lib/constants";

export function RouteStatusToggle({ id, status }: { id: string; status: ActiveStatusValue }) {
  const router = useRouter();
  const isActive = status === "ACTIVE";
  const nextStatus: ActiveStatusValue = isActive ? "INACTIVE" : "ACTIVE";

  return (
    <ConfirmDialog
      trigger={
        <Button type="button" variant="outline" size="sm">
          {isActive ? "Deactivate" : "Activate"}
        </Button>
      }
      title={`${isActive ? "Deactivate" : "Activate"} this route?`}
      description={
        isActive
          ? "The route and its assigned agent will lose access to it until reactivated."
          : "The route will become active and visible to its assigned agent again."
      }
      confirmLabel={isActive ? "Deactivate" : "Activate"}
      destructive={isActive}
      onConfirm={async () => {
        const result = await setRouteStatus(id, nextStatus);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success(`Route ${isActive ? "deactivated" : "activated"}`);
        router.refresh();
      }}
    />
  );
}
