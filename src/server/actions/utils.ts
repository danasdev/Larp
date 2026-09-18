import "server-only";

import type { z } from "zod";

import { failure, type FormState } from "@/lib/form-state";

export { failure, IDLE, success } from "@/lib/form-state";
export type { FormState } from "@/lib/form-state";

/**
 * Converte `FormData` em objeto, agrupando chaves repetidas em arrays.
 * Necessário para checkboxes múltiplos e listas dinâmicas (alternativas,
 * anexos, critérios de avaliação).
 */
export function formToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const key of new Set(formData.keys())) {
    // Arquivos ficam de fora: são lidos direto do FormData pelas ações que os
    // aceitam e validados em `file.service.ts`, não pelos schemas de texto.
    const values = formData.getAll(key).filter((value) => !(value instanceof File));

    if (values.length === 0) continue;

    result[key] = values.length > 1 || key.endsWith("[]") ? values : values[0];
  }

  return result;
}

type ParseResult<T> = { ok: true; data: T } | { ok: false; state: FormState };

/** Valida `FormData` com um schema Zod e devolve erros por campo. */
export function parseForm<S extends z.ZodType>(
  schema: S,
  formData: FormData,
): ParseResult<z.infer<S>> {
  const parsed = schema.safeParse(formToObject(formData));

  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const fieldErrors: Record<string, string[]> = {};

  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".") || "_form";
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }

  const first = parsed.error.issues[0]?.message ?? "Verifique os dados informados.";

  return { ok: false, state: failure(first, fieldErrors) };
}

/**
 * Converte listas paralelas de formulário (ids + notas) em pares.
 * Usado nos formulários de avaliação e de correção de desafios.
 */
export function zipScores(
  ids: string[],
  scores: string[],
): { criterionId: string; score: number }[] {
  return ids
    .map((criterionId, index) => ({
      criterionId,
      score: Number(scores[index]),
    }))
    .filter((entry) => Number.isFinite(entry.score) && entry.score > 0);
}
