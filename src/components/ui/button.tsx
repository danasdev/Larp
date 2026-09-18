import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "outline"
  | "danger"
  | "success";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-gold-500 text-black font-semibold hover:bg-gold-400 active:bg-gold-600 shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset]",
  secondary: "bg-overlay text-ink hover:bg-line border border-line hover:border-line-strong",
  ghost: "text-ink-muted hover:text-ink hover:bg-overlay",
  outline: "border border-line-strong text-ink hover:border-gold-500 hover:text-gold-300",
  danger: "bg-danger/12 text-danger border border-danger/35 hover:bg-danger/20",
  success: "bg-success/12 text-success border border-success/35 hover:bg-success/20",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2.5",
  icon: "h-9 w-9 justify-center",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center rounded-lg transition-all duration-150 select-none",
    "disabled:pointer-events-none disabled:opacity-45",
    "active:scale-[0.985]",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={buttonStyles(variant, size, className)} {...props} />;
}

type LinkButtonProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function LinkButton({ variant, size, className, ...props }: LinkButtonProps) {
  return <Link className={buttonStyles(variant, size, className)} {...props} />;
}
