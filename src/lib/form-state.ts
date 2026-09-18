/**
 * Estado padrão dos formulários, compartilhado entre servidor e cliente.
 *
 * Vive fora de `server/` porque os componentes de formulário (client)
 * precisam do tipo e do valor inicial para `useActionState`.
 */
export type FormState =
  | { status: "idle" }
  | { status: "success"; message?: string; redirectTo?: string; data?: unknown }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]> };

export const IDLE: FormState = { status: "idle" };

export function success(message?: string, data?: unknown): FormState {
  return { status: "success", message, data };
}

export function failure(message: string, fieldErrors?: Record<string, string[]>): FormState {
  return { status: "error", message, fieldErrors };
}
