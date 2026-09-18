import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/lib/db";
import { canAccessAdmin, hasPermission, type Permission } from "@/lib/domain/roles";

import {
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  signSession,
  verifySession,
  type SessionPayload,
} from "./jwt";

export type SessionUser = {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: string;
  status: string;
  avatarUrl: string | null;
  xp: number;
  cohortId: string | null;
  teamId: string | null;
};

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await signSession(payload);
  const store = await cookies();

  store.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTIONS);
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Usuário autenticado da requisição atual, ou `null`.
 *
 * Sempre relê o usuário do banco: alterações de papel, status ou
 * desativação passam a valer imediatamente, sem esperar o token expirar.
 * `cache` evita consultas repetidas dentro do mesmo render.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (!token) return null;

  const payload = await verifySession(token);
  if (!payload) return null;

  const user = await db.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      username: true,
      fullName: true,
      role: true,
      status: true,
      avatarUrl: true,
      xp: true,
      cohortId: true,
      active: true,
      sessionVersion: true,
      teamMembership: { select: { teamId: true } },
    },
  });

  if (!user || !user.active) return null;

  // Token emitido antes de uma troca de senha deixa de valer.
  if (user.sessionVersion !== payload.sessionVersion) return null;

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    cohortId: user.cohortId,
    teamId: user.teamMembership?.teamId ?? null,
  };
});

/** Exige autenticação; redireciona para o login preservando o destino. */
export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    const target = returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login";
    redirect(target);
  }

  return user;
}

/**
 * Exige acesso à área administrativa.
 *
 * Esta é a barreira real: o middleware apenas filtra o tráfego óbvio,
 * mas toda página e ação de `/admin` passa por aqui, revalidando o papel
 * direto no banco. Trocar a URL não concede acesso.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");

  if (!canAccessAdmin(user.role)) {
    redirect("/acesso-negado");
  }

  return user;
}

/** Exige uma permissão específica dentro da área administrativa. */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireAdmin();

  if (!hasPermission(user.role, permission)) {
    redirect("/acesso-negado");
  }

  return user;
}
