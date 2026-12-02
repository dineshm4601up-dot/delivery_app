"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import type { Profile } from "@/lib/types/domain";

export function AgentsTable({ data }: { data: Profile[] }) {
  const columns: DataTableColumn<Profile>[] = [
    {
      key: "name",
      header: "Name",
      cell: (a) => (
        <Link href={`/admin/agents/${a.id}`} className="font-medium hover:underline">
          {a.full_name}
        </Link>
      ),
    },
    {
      key: "employee_code",
      header: "Employee Code",
      cell: (a) => <span className="font-mono text-xs text-muted-foreground">{a.employee_code ?? "-"}</span>,
    },
    { key: "phone", header: "Phone", cell: (a) => a.phone || "-" },
    { key: "status", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(a) => a.id}
      emptyTitle="No agents found"
      emptyDescription="Try adjusting your search or filters, or create a new agent."
    />
  );
}
