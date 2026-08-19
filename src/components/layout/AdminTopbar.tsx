"use client";

import { useState } from "react";
import { Menu, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AdminNavLinks } from "@/components/layout/AdminSidebar";
import { SignOutButton } from "@/components/layout/SignOutButton";

export function AdminTopbar({ fullName }: { fullName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="flex h-14 items-center justify-between gap-3 border-b bg-card px-4 md:px-6">
      <div className="flex items-center gap-2 md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button type="button" variant="ghost" size="icon" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SheetHeader className="h-14 flex-row items-center gap-2 border-b px-4 py-0">
              <Truck className="size-5 text-primary" aria-hidden="true" />
              <SheetTitle className="text-sm">Delivery Admin</SheetTitle>
            </SheetHeader>
            <div className="p-3">
              <AdminNavLinks onNavigate={() => setOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
        <span className="text-sm font-semibold">Delivery Admin</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <span className="hidden text-sm text-muted-foreground sm:inline">{fullName}</span>
        <SignOutButton />
      </div>
    </header>
  );
}
