import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { LogoutButton } from "@/components/layout/logout-button";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { SidebarNav, type NavItem } from "@/components/layout/nav";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/data";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission, ROLE_LABELS, type Permission, type Role } from "@/lib/domain/roles";
import { db } from "@/lib/db";

type AdminNavItem = NavItem & { permission: Permission };

const NAV: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "gauge", exact: true, permission: "admin.access" },
  {
    href: "/admin/processo-seletivo",
    label: "Processo Seletivo",
    icon: "star",
    permission: "participants.view",
  },
  {
    href: "/admin/participantes",
    label: "Participantes",
    icon: "users",
    permission: "participants.view",
  },
  { href: "/admin/equipes", label: "Equipes", icon: "users-round", permission: "teams.view" },
  { href: "/admin/turmas", label: "Turmas", icon: "calendar", permission: "cohorts.manage" },
  {
    href: "/admin/encontros",
    label: "Encontros",
    icon: "calendar-check",
    permission: "cohorts.manage",
  },
  { href: "/admin/modulos", label: "Módulos", icon: "layers", permission: "content.manage" },
  { href: "/admin/conteudos", label: "Conteúdos", icon: "book-open", permission: "content.manage" },
  { href: "/admin/questoes", label: "Questões", icon: "circle-help", permission: "content.manage" },
  { href: "/admin/desafios", label: "Desafios", icon: "flag", permission: "content.manage" },
  { href: "/admin/entregas", label: "Entregas", icon: "inbox", permission: "challenges.review" },
  {
    href: "/admin/avaliacoes",
    label: "Avaliações",
    icon: "clipboard-check",
    permission: "evaluations.view",
  },
  {
    href: "/admin/conquistas",
    label: "Conquistas",
    icon: "award",
    permission: "achievements.manage",
  },
  { href: "/admin/avisos", label: "Avisos", icon: "megaphone", permission: "announcements.manage" },
  {
    href: "/admin/configuracoes",
    label: "Configurações",
    icon: "settings",
    permission: "settings.manage",
  },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  // A navegação mostra apenas o que o papel realmente pode acessar.
  const allowed = NAV.filter((item) => hasPermission(admin.role, item.permission));

  const pendingSubmissions = hasPermission(admin.role, "challenges.review")
    ? await db.challengeSubmission.count({
        where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
      })
    : 0;

  const items = allowed.map((item) =>
    item.href === "/admin/entregas" && pendingSubmissions > 0
      ? { ...item, badge: pendingSubmissions }
      : item,
  );

  return (
    <div className="flex min-h-dvh bg-void">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 py-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Logo hideWordmark markClassName="h-8 w-8" />
            <span className="flex flex-col leading-none">
              <span className="font-display text-base font-bold">LARP</span>
              <span className="label-tech mt-0.5 text-[0.5rem]">Administração</span>
            </span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-4">
          <SidebarNav items={items} />

          <p className="label-tech mt-6 mb-2">Participante</p>
          <SidebarNav
            items={[{ href: "/dashboard", label: "Ver como participante", icon: "user-round" }]}
          />
        </div>

        <div className="space-y-2 border-t border-line p-4">
          <div className="flex items-center gap-2.5 rounded-lg bg-void p-2.5">
            <Avatar name={admin.fullName} src={admin.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-ink">{admin.fullName}</p>
              <p className="label-tech text-[0.5625rem]">
                {ROLE_LABELS[admin.role as Role] ?? admin.role}
              </p>
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur sm:px-6">
          <Link href="/admin" className="lg:hidden">
            <Logo hideWordmark markClassName="h-7 w-7" />
          </Link>

          <Badge tone="gold" className="hidden lg:inline-flex">
            Área administrativa
          </Badge>

          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-ink-muted sm:block">{admin.fullName}</span>
            <MobileMenu
              entries={[
                ...items,
                { href: "/dashboard", label: "Ver como participante", icon: "user-round" },
              ]}
              footer={<LogoutButton />}
            />
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
