"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";


import { Logo } from "@/components/brand/logo";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** `icon` é a chave do ícone — ver observação em `nav.tsx`. */
export type MenuEntry = {
  href: string;
  label: string;
  icon: string;
};

/** Gaveta lateral com a navegação completa no mobile. */
export function MobileMenu({
  entries,
  footer,
}: {
  entries: MenuEntry[];
  footer?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menu"
        className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-overlay hover:text-ink lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden animate-fade"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="ml-auto flex h-full w-[17rem] max-w-[85vw] flex-col border-l border-line bg-surface animate-rise">
            <div className="flex items-center justify-between border-b border-line px-4 py-4">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar menu"
                className="rounded-lg p-1.5 text-ink-dim transition-colors hover:bg-overlay hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
              {entries.map((entry) => {
                const active =
                  pathname === entry.href || pathname.startsWith(`${entry.href}/`);

                return (
                  <Link
                    key={entry.href}
                    href={entry.href}
                    // Fecha a gaveta ao navegar, sem depender de um efeito.
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                      active
                        ? "bg-gold-500/10 text-gold-300"
                        : "text-ink-muted hover:bg-overlay hover:text-ink",
                    )}
                  >
                    <Icon name={entry.icon} className="h-4 w-4 shrink-0" />
                    {entry.label}
                  </Link>
                );
              })}
            </nav>

            {footer && <div className="border-t border-line p-3">{footer}</div>}
          </div>
        </div>
      )}
    </>
  );
}
