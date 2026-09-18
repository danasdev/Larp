import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import type { FormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

const ALERT_TONES = {
  info: { box: "border-info/30 bg-info/8 text-info", Icon: Info },
  success: { box: "border-success/30 bg-success/8 text-success", Icon: CircleCheck },
  warning: { box: "border-warning/30 bg-warning/8 text-warning", Icon: TriangleAlert },
  danger: { box: "border-danger/30 bg-danger/8 text-danger", Icon: CircleAlert },
};

export type AlertTone = keyof typeof ALERT_TONES;

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const { box, Icon } = ALERT_TONES[tone];

  return (
    <div
      className={cn("flex gap-3 rounded-lg border p-3.5 text-sm animate-fade", box, className)}
      role={tone === "danger" ? "alert" : "status"}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn("text-ink-muted", title && "mt-1")}>{children}</div>}
      </div>
    </div>
  );
}

/** Renderiza o retorno padronizado das server actions. */
export function FormFeedback({ state, className }: { state: FormState; className?: string }) {
  if (state.status === "idle") return null;

  if (state.status === "error") {
    return (
      <Alert tone="danger" className={className}>
        {state.message}
      </Alert>
    );
  }

  if (!state.message) return null;

  return (
    <Alert tone="success" className={className}>
      {state.message}
    </Alert>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-overlay text-ink-dim">
          {icon}
        </div>
      )}
      <p className="font-display text-base font-medium text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "animate-shimmer rounded-lg bg-[linear-gradient(90deg,var(--color-overlay)_25%,var(--color-line)_50%,var(--color-overlay)_75%)] bg-[length:200%_100%]",
        className,
      )}
      {...props}
    />
  );
}

export function LoadingBlock({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink-dim">
      <div className="h-8 w-8 animate-gear rounded-full border-2 border-line border-t-gold-500" />
      <p className="label-tech">{label}</p>
    </div>
  );
}
