import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Truck } from "lucide-react";
import { SignOutButton } from "@/components/layout/SignOutButton";
import { getCurrentProfile } from "@/lib/queries/profile";
import { APP_ROUTES } from "@/lib/constants";

export default async function AgentLayout({ children }: { children: ReactNode }) {
  const profile = await getCurrentProfile();

  if (!profile || profile.role !== "AGENT") {
    redirect(APP_ROUTES.login);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b bg-card px-4">
        <div className="flex items-center gap-2">
          <Truck className="size-5 text-primary" aria-hidden="true" />
          <div className="leading-tight">
            <p className="text-sm font-semibold">{profile.full_name}</p>
            <p className="text-xs text-muted-foreground">Field Agent</p>
          </div>
        </div>
        <SignOutButton />
      </header>
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}
