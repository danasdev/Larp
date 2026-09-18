"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * `icon` é a CHAVE do ícone (string), não o componente.
 * Componentes React não podem ser serializados de um Server Component
 * para um Client Component — a resolução acontece aqui, no cliente.
 */
export type NavItem = {
  href: string;
  label: string;
  icon: string;
  /** Marca o item como ativo apenas na correspondência exata. */
  exact?: boolean;
  badge?: number;
};

function useIsActive() {
  const pathname = usePathname();

  return (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Navegação lateral (desktop). */
export function SidebarNav({ items }: { items: NavItem[] }) {
  const isActive = useIsActive();

  return (
    <nav className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(item);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-gold-500/10 text-gold-300"
                : "text-ink-muted hover:bg-overlay hover:text-ink",
            )}
          >
            {active && (
              <span
                aria-hidden
                className="absolute top-1/2 -left-3 h-5 w-[3px] -translate-y-1/2 rounded-r bg-gold-500"
              />
            )}
            <Icon name={item.icon} className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge ? (
              <span className="rounded-full bg-gold-500 px-1.5 py-0.5 text-[0.625rem] font-semibold text-black tabular-nums">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior (mobile) com os destinos principais. */
export function BottomNav({ items }: { items: NavItem[] }) {
  const isActive = useIsActive();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Navegação principal"
    >
      <div className="flex items-stretch">
        {items.map((item) => {
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[0.625rem] transition-colors",
                active ? "text-gold-400" : "text-ink-dim",
              )}
            >
              {active && (
                <span aria-hidden className="absolute top-0 h-[2px] w-8 rounded-b bg-gold-500" />
              )}
              <span className="relative">
                <Icon name={item.icon} className="h-5 w-5" />
                {item.badge ? (
                  <span className="absolute -top-1 -right-1.5 min-w-3.5 rounded-full bg-gold-500 px-1 text-[0.5rem] leading-3.5 font-semibold text-black">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                ) : null}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
