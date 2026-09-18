import { LogOut } from "lucide-react";

import { logoutAction } from "@/server/actions/auth.actions";
import { cn } from "@/lib/utils";

export function LogoutButton({ className, label = "Sair" }: { className?: string; label?: string }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger",
          className,
        )}
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {label}
      </button>
    </form>
  );
}
