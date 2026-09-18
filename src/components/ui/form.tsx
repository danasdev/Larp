import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

const CONTROL_BASE =
  "w-full rounded-lg border border-line bg-void px-3 text-sm text-ink placeholder:text-ink-dim " +
  "transition-colors outline-none focus:border-gold-500/60 focus:bg-surface " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger/60";

/** Campo com rótulo, dica e mensagem de erro acessível. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string[];
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const message = error?.[0];

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
          {label}
          {required && <span className="ml-1 text-gold-500">*</span>}
        </label>
      )}
      {children}
      {message ? (
        <p className="text-xs text-danger" role="alert">
          {message}
        </p>
      ) : (
        hint && <p className="text-xs text-ink-dim">{hint}</p>
      )}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(CONTROL_BASE, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(CONTROL_BASE, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(CONTROL_BASE, "h-10 pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({
  label,
  description,
  className,
  ...props
}: ComponentProps<"input"> & { label: string; description?: string }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-void p-3 transition-colors",
        "hover:border-line-strong has-checked:border-gold-500/50 has-checked:bg-gold-500/[0.06]",
        className,
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-gold-500"
        {...props}
      />
      <span className="min-w-0">
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-ink-dim">{description}</span>}
      </span>
    </label>
  );
}

/** Alternativa em formato de cartão — usada em questões e opções de escolha. */
export function RadioCard({
  label,
  description,
  className,
  ...props
}: ComponentProps<"input"> & { label: ReactNode; description?: string }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-void p-3.5 transition-all",
        "hover:border-line-strong has-checked:border-gold-500/60 has-checked:bg-gold-500/[0.07]",
        "has-disabled:cursor-not-allowed has-disabled:opacity-70",
        className,
      )}
    >
      <input type="radio" className="mt-0.5 h-4 w-4 shrink-0 accent-gold-500" {...props} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="mt-1 block text-xs text-ink-muted">{description}</span>}
      </span>
    </label>
  );
}

/** Interruptor para configurações booleanas. */
export function Toggle({
  label,
  description,
  className,
  ...props
}: ComponentProps<"input"> & { label: string; description?: string }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-void p-3.5",
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-ink-dim">{description}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" {...props} />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-gold-500 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-ink after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-black"
      />
    </label>
  );
}

export function FormGrid({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", className)} {...props} />;
}
