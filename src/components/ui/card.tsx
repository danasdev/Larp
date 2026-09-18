import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

type CardProps = ComponentProps<"div"> & {
  /** Realce dourado para o item ativo/principal da tela. */
  accent?: boolean;
  /** Canto chanfrado — assinatura visual dos cards de destaque. */
  notched?: boolean;
  interactive?: boolean;
};

export function Card({
  accent = false,
  notched = false,
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "border bg-surface transition-colors duration-200",
        notched ? "notched rounded-none" : "rounded-xl",
        accent ? "border-gold-500/35 bg-gold-500/[0.035]" : "border-line",
        interactive && "hover:border-line-strong hover:bg-raised",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("font-display text-base font-semibold text-ink", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("mt-1 text-sm text-ink-muted", className)} {...props} />;
}

export function CardBody({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-4 py-4 sm:px-5 sm:py-5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5",
        className,
      )}
      {...props}
    />
  );
}

/** Cabeçalho de seção com rótulo técnico e ação opcional à direita. */
export function SectionHeader({
  label,
  title,
  description,
  action,
  className,
}: {
  label?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        {label && <p className="label-tech mb-1">{label}</p>}
        <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
