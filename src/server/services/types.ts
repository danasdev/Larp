import "server-only";

import type { db } from "@/lib/db";

/**
 * Cliente Prisma aceito pelos serviços: a instância normal ou o cliente
 * transacional recebido em `$transaction`. Permite compor operações sem
 * duplicar a lógica de escrita.
 */
export type DbClient = typeof db | Parameters<Parameters<typeof db.$transaction>[0]>[0];

/** Resultado padronizado das ações do servidor. */
export type ActionResult<T = void> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function actionOk(): ActionResult<void>;
export function actionOk<T>(data: T, message?: string): ActionResult<T>;
export function actionOk<T>(data?: T, message?: string): ActionResult<T | undefined> {
  return { ok: true, data, message };
}

export function actionError(
  error: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}
