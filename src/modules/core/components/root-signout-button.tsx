"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { performLogout } from "@/lib/logout";

export function RootSignOutButton() {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => void performLogout()}
      className="text-xs! font-medium! text-slate-700! dark:text-slate-300! bg-white! dark:bg-slate-900! border-slate-300! dark:border-slate-700! rounded-lg! hover:bg-slate-50! dark:hover:bg-slate-800! shadow-xs!"
    >
      <LogOut size={14} className="text-slate-400" aria-hidden="true" />
      Sign out
    </Button>
  );
}
