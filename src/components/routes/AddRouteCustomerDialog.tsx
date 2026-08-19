"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addRouteCustomer } from "@/lib/actions/routes";
import type { Customer } from "@/lib/types/domain";

export function AddRouteCustomerDialog({
  routeId,
  candidates,
}: {
  routeId: string;
  candidates: Pick<Customer, "id" | "customer_code" | "customer_name">[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!selectedId) return;
    setIsSubmitting(true);
    const result = await addRouteCustomer(routeId, selectedId);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Customer added to route");
    setSelectedId("");
    setOpen(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" disabled={candidates.length === 0}>
          <Plus className="size-4" />
          Add Customer
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add customer to route</DialogTitle>
          <DialogDescription>
            The customer will be added as the last stop. Use the up/down buttons to reorder afterwards.
          </DialogDescription>
        </DialogHeader>
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a customer" />
          </SelectTrigger>
          <SelectContent>
            {candidates.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.customer_name} ({c.customer_code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button type="button" onClick={handleAdd} disabled={!selectedId || isSubmitting}>
            {isSubmitting ? "Adding..." : "Add to route"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
