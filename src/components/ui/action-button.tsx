"use client";

import { useState, useTransition, type ReactNode } from "react";

import { GearSpinner } from "@/components/brand/logo";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import type { FormState } from "@/lib/form-state";

type ActionButtonProps = {
  action: () => Promise<FormState | void>;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Texto do aviso de confirmação — omita para executar direto. */
  confirm?: string;
  title?: string;
  onDone?: (state: FormState | void) => void;
};

/**
 * Dispara uma server action já vinculada aos seus argumentos.
 * Usado em ações pontuais (excluir, publicar, bloquear) fora de formulários.
 */
export function ActionButton({
  action,
  children,
  variant = "secondary",
  size = "sm",
  className,
  confirm,
  title,
  onDone,
}: ActionButtonProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    if (confirm && !window.confirm(confirm)) return;

    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && result.status === "error") setError(result.message);
      onDone?.(result);
    });
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={pending}
        onClick={run}
        title={title}
      >
        {pending && <GearSpinner className="h-3.5 w-3.5 text-current" />}
        {children}
      </Button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );
}
