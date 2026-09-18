"use client";

import { useFormStatus } from "react-dom";

import { GearSpinner } from "@/components/brand/logo";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Botão de envio com estado de carregamento automático.
 * Precisa estar dentro do `<form>` para ler `useFormStatus`.
 */
export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  size = "md",
  className,
  disabled,
  name,
  value,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
  /** Permite que o botão contribua com um campo no envio do formulário. */
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      name={name}
      value={value}
      variant={variant}
      size={size}
      disabled={pending || disabled}
      aria-busy={pending}
      className={cn(className)}
    >
      {pending && <GearSpinner className="h-4 w-4 text-current" />}
      {pending ? (pendingLabel ?? "Enviando…") : children}
    </Button>
  );
}
