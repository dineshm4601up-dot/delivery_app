import { Users, UserCog, Route as RouteIcon, ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { getDashboardStats } from "@/lib/queries/dashboard";

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of customers, agents and routes." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Customers" value={stats.totalCustomers} icon={Users} />
        <StatCard label="Total Agents" value={stats.totalAgents} icon={UserCog} />
        <StatCard label="Active Routes" value={stats.activeRoutes} icon={RouteIcon} />
        <StatCard label="Today's Assigned Customers" value={stats.todaysAssignedCustomers} icon={ClipboardList} />
      </div>
    </div>
  );
}
