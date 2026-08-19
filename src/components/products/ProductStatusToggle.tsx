"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { setProductStatus } from "@/lib/actions/products";
import type { ActiveStatusValue } from "@/lib/constants";

export function ProductStatusToggle({ id, status }: { id: string; status: ActiveStatusValue }) {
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
      title={`${isActive ? "Deactivate" : "Activate"} this product?`}
      description={
        isActive
          ? "The product will be marked inactive in the catalog."
          : "The product will become active in the catalog again."
      }
      confirmLabel={isActive ? "Deactivate" : "Activate"}
      destructive={isActive}
      onConfirm={async () => {
        const result = await setProductStatus(id, nextStatus);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success(`Product ${isActive ? "deactivated" : "activated"}`);
        router.refresh();
      }}
    />
  );
}
