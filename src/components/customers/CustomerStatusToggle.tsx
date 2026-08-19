"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { setCustomerStatus } from "@/lib/actions/customers";
import type { ActiveStatusValue } from "@/lib/constants";

export function CustomerStatusToggle({ id, status }: { id: string; status: ActiveStatusValue }) {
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
      title={`${isActive ? "Deactivate" : "Activate"} this customer?`}
      description={
        isActive
          ? "The customer will be hidden from active lists and route assignment until reactivated."
          : "The customer will become available for route assignment again."
      }
      confirmLabel={isActive ? "Deactivate" : "Activate"}
      destructive={isActive}
      onConfirm={async () => {
        const result = await setCustomerStatus(id, nextStatus);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success(`Customer ${isActive ? "deactivated" : "activated"}`);
        router.refresh();
      }}
    />
  );
}
