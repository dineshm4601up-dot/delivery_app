"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function SearchInput({
  defaultValue,
  placeholder,
  onSearch,
  className,
}: {
  defaultValue?: string;
  placeholder?: string;
  onSearch: (value: string) => void;
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");

  useEffect(() => {
    const timeout = setTimeout(() => onSearch(value), 350);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={cn("relative w-full sm:w-64", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder ?? "Search..."}
        className="pl-8"
      />
    </div>
  );
}
