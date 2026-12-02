"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Package, UserCog, Route as RouteIcon, Truck, ClipboardList, PackageCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_ROUTES } from "@/lib/constants";

const NAV_ITEMS = [
  { href: APP_ROUTES.adminDashboard, label: "Dashboard", icon: LayoutDashboard },
  { href: APP_ROUTES.adminCustomers, label: "Customers", icon: Users },
  { href: APP_ROUTES.adminProducts, label: "Products", icon: Package },
  { href: APP_ROUTES.adminAgents, label: "Agents", icon: UserCog },
  { href: APP_ROUTES.adminRoutes, label: "Routes", icon: RouteIcon },
  { href: APP_ROUTES.adminOrders, label: "Orders", icon: ClipboardList },
  { href: APP_ROUTES.adminDeliveries, label: "Deliveries", icon: PackageCheck },
];

export function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminSidebar() {
  return (
    <aside className="hidden w-56 shrink-0 border-r bg-card md:flex md:flex-col">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Truck className="size-5 text-primary" aria-hidden="true" />
        <span className="text-sm font-semibold">Delivery Admin</span>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <AdminNavLinks />
      </div>
    </aside>
  );
}
