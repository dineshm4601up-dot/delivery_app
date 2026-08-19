"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { createCategory } from "@/lib/actions/products";
import type { ProductCategory } from "@/lib/types/domain";

export function CategoryQuickAdd({ onCreated }: { onCreated: (category: ProductCategory) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    if (!name.trim()) {
      setError("Category name is required");
      return;
    }

    setIsSubmitting(true);
    const result = await createCategory({ name: name.trim() });
    setIsSubmitting(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    toast.success("Category created");
    onCreated({ id: result.data.id, name: name.trim(), status: "ACTIVE", created_at: "", updated_at: "" });
    setName("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Plus className="size-4" />
          New category
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New product category</DialogTitle>
          <DialogDescription>Add a category, then select it for this product.</DialogDescription>
        </DialogHeader>
        <FormField label="Category name" htmlFor="category-name" error={error ?? undefined} required>
          <Input id="category-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </FormField>
        <DialogFooter>
          <Button type="button" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create category"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
