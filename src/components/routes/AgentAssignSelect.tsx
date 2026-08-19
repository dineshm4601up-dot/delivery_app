"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserCog } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { assignAgentToRoute, unassignAgentFromRoute } from "@/lib/actions/routes";
import type { Profile } from "@/lib/types/domain";

export function AgentAssignSelect({
  routeId,
  activeAgent,
  availableAgents,
}: {
  routeId: string;
  activeAgent: Profile | null;
  availableAgents: Pick<Profile, "id" | "full_name" | "employee_code">[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(activeAgent?.id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAssign = async () => {
    if (!selectedId) return;
    setIsSubmitting(true);
    const result = await assignAgentToRoute(routeId, selectedId);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Agent assigned to route");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <UserCog className="size-4 text-muted-foreground" />
        <CardTitle className="text-sm font-medium">Assigned Agent</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select value={selectedId} onValueChange={setSelectedId}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Select an agent" />
            </SelectTrigger>
            <SelectContent>
              {availableAgents.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.full_name} {a.employee_code ? `(${a.employee_code})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            size="sm"
            disabled={!selectedId || selectedId === activeAgent?.id || isSubmitting}
            onClick={handleAssign}
          >
            {activeAgent ? "Change agent" : "Assign agent"}
          </Button>
          {activeAgent ? (
            <ConfirmDialog
              trigger={
                <Button type="button" variant="outline" size="sm">
                  Unassign
                </Button>
              }
              title="Unassign this agent?"
              description="The route will have no assigned agent until a new one is assigned."
              confirmLabel="Unassign"
              destructive
              onConfirm={async () => {
                const result = await unassignAgentFromRoute(routeId);
                if (!result.success) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Agent unassigned");
                setSelectedId("");
                router.refresh();
              }}
            />
          ) : null}
        </div>
        {!availableAgents.length ? (
          <p className="text-sm text-muted-foreground">No active agents available. Create one first.</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
