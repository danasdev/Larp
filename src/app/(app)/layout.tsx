import { Bell } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { LogoutButton } from "@/components/layout/logout-button";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { BottomNav, SidebarNav, type NavItem } from "@/components/layout/nav";
import { Avatar } from "@/components/ui/data";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/domain/roles";
import { formatNumber } from "@/lib/utils";
import { getLevelInfo } from "@/server/services/level.service";
import { countUnread } from "@/server/services/notification.service";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "layout-dashboard", exact: true },
  { href: "/trilha", label: "Trilha", icon: "layers" },
  { href: "/desafios", label: "Desafios", icon: "flag" },
  { href: "/encontros", label: "Encontros", icon: "calendar-check" },
  { href: "/equipe", label: "Equipe", icon: "users" },
  { href: "/ranking", label: "Ranking", icon: "trophy" },
  { href: "/conquistas", label: "Conquistas", icon: "award" },
  { href: "/avisos", label: "Avisos", icon: "megaphone" },
  { href: "/inscricao", label: "Minha inscrição", icon: "clipboard-list" },
  { href: "/perfil", label: "Perfil", icon: "user-round" },
];

const MOBILE_PRIMARY = NAV.filter((item) =>
  ["/dashboard", "/trilha", "/desafios", "/encontros", "/perfil"].includes(item.href),
);

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [level, unread] = await Promise.all([getLevelInfo(user.xp), countUnread(user.id)]);

  return (
    <div className="flex min-h-dvh bg-void">
      {/* ---------------------------------------------------------- desktop */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 py-5">
          <Link href="/dashboard">
            <Logo />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-6">
          <SidebarNav items={NAV} />

          {canAccessAdmin(user.role) && (
            <>
              <p className="label-tech mt-6 mb-2">Organização</p>
              <SidebarNav
                items={[{ href: "/admin", label: "Painel administrativo", icon: "shield" }]}
              />
            </>
          )}
        </div>

        <div className="space-y-3 border-t border-line p-4">
          <div className="rounded-lg border border-line bg-void p-3">
            <div className="flex items-baseline justify-between">
              <span className="label-tech">Nível {level.level}</span>
              <span className="font-mono text-xs text-gold-400">{formatNumber(user.xp)} XP</span>
            </div>
            <p className="mt-0.5 font-display text-sm font-semibold text-ink">{level.name}</p>
            <ProgressBar value={level.progressPercent} size="sm" className="mt-2" />
            <p className="mt-1.5 text-[0.6875rem] text-ink-dim">
              {level.isMaxLevel
                ? "Nível máximo alcançado"
                : `${formatNumber(level.nextLevelAtXp! - user.xp)} XP para ${level.nextLevelName}`}
            </p>
          </div>

          <LogoutButton />
        </div>
      </aside>

      {/* ------------------------------------------------------------ conteúdo */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur sm:px-6">
          <Link href="/dashboard" className="lg:hidden">
            <Logo hideWordmark markClassName="h-7 w-7" />
          </Link>

          <div className="hidden min-w-0 lg:block">
            <p className="label-tech">Bootcamp LARP</p>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              href="/notificacoes"
              aria-label={`Notificações${unread > 0 ? ` (${unread} não lidas)` : ""}`}
              className="relative rounded-lg p-2 text-ink-muted transition-colors hover:bg-overlay hover:text-ink"
            >
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[0.5625rem] font-semibold text-black tabular-nums">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>

            <Link href="/perfil" className="hidden lg:block" aria-label="Meu perfil">
              <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
            </Link>

            <MobileMenu
              entries={[
                ...NAV,
                ...(canAccessAdmin(user.role)
                  ? [{ href: "/admin", label: "Painel administrativo", icon: "shield" }]
                  : []),
              ]}
              footer={<LogoutButton />}
            />
          </div>
        </header>

        <main className="flex-1 px-4 pt-5 pb-24 sm:px-6 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <BottomNav items={MOBILE_PRIMARY} />
    </div>
  );
}
