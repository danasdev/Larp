import type { ComponentProps } from "react";

import type { StatusTone } from "@/lib/domain/enums";
import { cn } from "@/lib/utils";

const TONES: Record<StatusTone, string> = {
  neutral: "bg-overlay text-ink-muted border-line",
  muted: "bg-void text-ink-dim border-line",
  info: "bg-info/10 text-info border-info/30",
  gold: "bg-gold-500/12 text-gold-300 border-gold-500/35",
  success: "bg-success/10 text-success border-success/30",
  warning: "bg-warning/10 text-warning border-warning/30",
  danger: "bg-danger/10 text-danger border-danger/30",
};

type BadgeProps = ComponentProps<"span"> & {
  tone?: StatusTone;
  size?: "sm" | "md";
};

export function Badge({ tone = "neutral", size = "sm", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[0.6875rem]" : "px-2.5 py-1 text-xs",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Rótulo monoespaçado para códigos, PINs e identificadores. */
export function CodeTag({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-line bg-overlay px-1.5 py-0.5 font-mono text-[0.6875rem] tracking-wider text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}
