"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { SearchInput } from "@/components/shared/SearchInput";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DELIVERY_STATUS_META } from "@/lib/constants";
import type { DeliveryStatus } from "@/lib/types/database.types";
import type { Profile, Route } from "@/lib/types/domain";

const STATUS_OPTIONS: DeliveryStatus[] = [
  "PENDING",
  "ASSIGNED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "PARTIALLY_DELIVERED",
  "FAILED",
  "CANCELLED",
];

export function DeliveryFilters({
  routes,
  agents,
}: {
  routes: Pick<Route, "id" | "route_name">[];
  agents: Pick<Profile, "id" | "full_name">[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "ALL") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.replace(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <SearchInput
        defaultValue={searchParams.get("search") ?? ""}
        placeholder="Search order or customer"
        onSearch={(value) => setParam("search", value)}
      />
      <Input
        type="date"
        defaultValue={searchParams.get("date") ?? ""}
        onChange={(e) => setParam("date", e.target.value)}
        className="w-full sm:w-auto"
      />
      <Select defaultValue={searchParams.get("status") ?? "ALL"} onValueChange={(v) => setParam("status", v)}>
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All statuses</SelectItem>
          {STATUS_OPTIONS.map((s) => (
            <SelectItem key={s} value={s}>
              {DELIVERY_STATUS_META[s].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select defaultValue={searchParams.get("route") ?? "ALL"} onValueChange={(v) => setParam("route", v)}>
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="Route" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All routes</SelectItem>
          {routes.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.route_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select defaultValue={searchParams.get("agent") ?? "ALL"} onValueChange={(v) => setParam("agent", v)}>
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="Agent" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All agents</SelectItem>
          {agents.map((a) => (
            <SelectItem key={a.id} value={a.id}>
              {a.full_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
