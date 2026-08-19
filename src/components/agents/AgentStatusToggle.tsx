"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { setAgentStatus } from "@/lib/actions/agents";
import type { ActiveStatusValue } from "@/lib/constants";

export function AgentStatusToggle({ id, status }: { id: string; status: ActiveStatusValue }) {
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
      title={`${isActive ? "Deactivate" : "Activate"} this agent?`}
      description={
        isActive
          ? "The agent will no longer be able to sign in or access their assigned route."
          : "The agent will regain access to sign in and view their assigned route."
      }
      confirmLabel={isActive ? "Deactivate" : "Activate"}
      destructive={isActive}
      onConfirm={async () => {
        const result = await setAgentStatus(id, nextStatus);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success(`Agent ${isActive ? "deactivated" : "activated"}`);
        router.refresh();
      }}
    />
  );
}
