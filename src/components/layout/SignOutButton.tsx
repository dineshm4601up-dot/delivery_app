"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { APP_ROUTES } from "@/lib/constants";

export function SignOutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push(APP_ROUTES.login);
      router.refresh();
    });
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={handleSignOut} disabled={isPending}>
      <LogOut className="size-4" aria-hidden="true" />
      {isPending ? "Signing out..." : "Sign out"}
    </Button>
  );
}
