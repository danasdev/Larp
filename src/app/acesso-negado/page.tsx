import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";

import { Logo } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/domain/roles";

export const metadata: Metadata = { title: "Acesso negado" };

export default async function ForbiddenPage() {
  const user = await getCurrentUser();
  const home = user ? (canAccessAdmin(user.role) ? "/admin" : "/dashboard") : "/login";

  return (
    <div className="grid-blueprint flex min-h-dvh flex-col items-center justify-center bg-void px-5 text-center">
      <Logo className="mb-10" />

      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-danger/30 bg-danger/10 text-danger">
        <ShieldAlert className="h-6 w-6" />
      </span>

      <h1 className="font-display text-2xl font-semibold">Acesso negado</h1>

      <p className="mt-2 max-w-md text-sm text-ink-muted">
        Sua conta não tem permissão para acessar esta área. Se você acredita que isso é um
        engano, fale com a organização da LARP.
      </p>

      <LinkButton href={home} className="mt-7">
        Voltar para o início
      </LinkButton>
    </div>
  );
}
