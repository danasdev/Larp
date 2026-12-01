import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";

/**
 * Primeira barreira de acesso.
 *
 * Evita que requisições sem sessão cheguem às páginas, mas NÃO é a
 * autorização: cada página/ação de `/admin` confere o papel no banco através
 * de `requireAdmin()` (src/lib/auth/session.ts). O papel não é checado aqui
 * porque o do token fica congelado no login — quem fosse promovido a admin
 * seria barrado até sair e entrar de novo.
 */

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/redefinir-senha",
  "/acesso-negado",
];

const PARTICIPANT_ROUTES = [
  "/dashboard",
  "/trilha",
  "/desafios",
  "/equipe",
  "/ranking",
  "/conquistas",
  "/perfil",
  "/avisos",
  "/notificacoes",
  "/encontros",
  "/inscricao",
  // Destino do QR de presença — exige login preservando o código na URL.
  "/presenca",
];

function matches(pathname: string, routes: string[]): boolean {
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isProtectedRoute = isAdminRoute || matches(pathname, PARTICIPANT_ROUTES);

  if (!session && isProtectedRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Redirecionar quem já está autenticado para fora de /login e /cadastro é
  // decisão das próprias páginas, não daqui: só elas conseguem confirmar no
  // banco que o usuário do token ainda existe e está ativo. Fazer isso no
  // proxy criaria um laço infinito quando o token é válido mas a conta foi
  // removida ou desativada — o guard mandaria para /login e o proxy de volta.

  if (!session && !isProtectedRoute && !matches(pathname, PUBLIC_ROUTES)) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Todas as rotas exceto assets estáticos e arquivos com extensão.
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
