import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ActiveStatusValue } from "@/lib/constants";

export function StatusBadge({ status, className }: { status: ActiveStatusValue; className?: string }) {
  const isActive = status === "ACTIVE";
  return (
    <Badge
      variant="outline"
      className={cn(
        isActive
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
          : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400",
        className
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}
