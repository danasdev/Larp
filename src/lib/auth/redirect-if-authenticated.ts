import "server-only";

import { redirect } from "next/navigation";

import { canAccessAdmin } from "@/lib/domain/roles";

import { getCurrentUser } from "./session";

/**
 * Manda para dentro da aplicação quem já está autenticado.
 *
 * Usado nas telas de login e cadastro. Fica aqui, e não no `proxy.ts`,
 * porque só aqui é possível confirmar no banco que o usuário do token ainda
 * existe e está ativo — do contrário, uma conta removida ou desativada com
 * token ainda válido entraria num laço de redirecionamento.
 */
export async function redirectIfAuthenticated(): Promise<void> {
  const user = await getCurrentUser();

  if (user) {
    redirect(canAccessAdmin(user.role) ? "/admin" : "/dashboard");
  }
}
