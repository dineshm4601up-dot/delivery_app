import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminTopbar } from "@/components/layout/AdminTopbar";
import { getCurrentProfile } from "@/lib/queries/profile";
import { APP_ROUTES } from "@/lib/constants";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const profile = await getCurrentProfile();

  if (!profile || profile.role !== "ADMIN") {
    redirect(APP_ROUTES.login);
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-muted/30">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar fullName={profile.full_name} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
