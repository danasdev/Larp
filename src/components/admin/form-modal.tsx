"use client";

import { useActionState, useCallback, useState, type ReactNode } from "react";

import { FormFeedback } from "@/components/ui/feedback";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { IDLE, type FormState } from "@/lib/form-state";

export type FieldErrors = Record<string, string[]> | undefined;

type FormModalProps = {
  trigger: ReactNode;
  title: string;
  description?: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode | ((errors: FieldErrors) => ReactNode);
  submitLabel?: string;
  size?: "sm" | "md" | "lg";
  /**
   * Mantém o diálogo aberto após salvar — usado quando a resposta traz
   * algo que precisa ser lido na hora (ex.: o PIN da equipe).
   */
  keepOpenOnSuccess?: boolean;
};

/**
 * Diálogo + formulário com validação do servidor.
 * Padroniza todos os CRUDs administrativos.
 */
export function FormModal({
  trigger,
  title,
  description,
  action,
  children,
  submitLabel = "Salvar",
  size = "md",
  keepOpenOnSuccess = false,
}: FormModalProps) {
  const [open, setOpen] = useState(false);

  // Fechar dentro da própria ação (em vez de num efeito reagindo ao estado)
  // evita renderizações em cascata e mantém o fluxo explícito.
  const runAndClose = useCallback(
    async (previous: FormState, formData: FormData) => {
      const result = await action(previous, formData);

      if (result.status === "success" && !keepOpenOnSuccess) setOpen(false);

      return result;
    },
    [action, keepOpenOnSuccess],
  );

  const [state, formAction] = useActionState(runAndClose, IDLE);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      trigger={trigger}
      title={title}
      description={description}
      size={size}
    >
      <form action={formAction} className="space-y-4">
        <FormFeedback state={state} />

        {typeof children === "function" ? children(errors) : children}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg px-4 py-2 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            Cancelar
          </button>
          <SubmitButton pendingLabel="Salvando…">{submitLabel}</SubmitButton>
        </div>
      </form>
    </Modal>
  );
}
