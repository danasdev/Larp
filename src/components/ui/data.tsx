import type { ComponentProps, ReactNode } from "react";

import { cn, formatNumber, hexToRgba, initials } from "@/lib/utils";

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  color?: string;
  className?: string;
  ring?: boolean;
};

const AVATAR_SIZES = {
  xs: "h-6 w-6 text-[0.625rem]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
};

export function Avatar({ name, src, size = "md", color, className, ring }: AvatarProps) {
  const style = color
    ? { backgroundColor: hexToRgba(color, 0.16), color, borderColor: hexToRgba(color, 0.4) }
    : undefined;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-overlay font-display font-semibold text-gold-300 select-none",
        ring && "ring-2 ring-gold-500/25 ring-offset-2 ring-offset-void",
        AVATAR_SIZES[size],
        className,
      )}
      style={style}
      title={name}
    >
      {src ? (
        // Avatares vêm de URLs externas cadastradas pelo participante.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function AvatarGroup({
  people,
  max = 5,
  size = "sm",
}: {
  people: { id: string; fullName: string; avatarUrl?: string | null }[];
  max?: number;
  size?: AvatarProps["size"];
}) {
  const visible = people.slice(0, max);
  const rest = people.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((person) => (
        <Avatar
          key={person.id}
          name={person.fullName}
          src={person.avatarUrl}
          size={size}
          className="ring-2 ring-surface"
        />
      ))}
      {rest > 0 && (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full border border-line bg-overlay text-ink-muted ring-2 ring-surface",
            AVATAR_SIZES[size ?? "sm"],
          )}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "gold" | "success" | "warning" | "danger";
  className?: string;
}) {
  const tones = {
    default: "text-ink",
    gold: "text-gold-400",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="label-tech">{label}</p>
        {icon && <span className="text-ink-dim">{icon}</span>}
      </div>
      <p className={cn("mt-2 font-display text-2xl font-semibold tabular-nums", tones[tone])}>
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-dim">{hint}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ tabelas

export function TableWrap({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("overflow-x-auto rounded-xl border border-line bg-surface", className)}
      {...props}
    />
  );
}

export function Table({ className, ...props }: ComponentProps<"table">) {
  return <table className={cn("w-full min-w-[40rem] text-left text-sm", className)} {...props} />;
}

export function Th({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      className={cn(
        "label-tech border-b border-line px-4 py-3 font-normal whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("border-b border-line/60 px-4 py-3 align-middle", className)} {...props} />;
}

export function Tr({ className, ...props }: ComponentProps<"tr">) {
  return <tr className={cn("transition-colors hover:bg-raised/60", className)} {...props} />;
}

/** Barra de identidade visual da equipe. */
export function TeamChip({
  name,
  color,
  className,
}: {
  name: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-sm text-ink", className)}
      title={name}
    >
      <span
        aria-hidden
        className="h-2.5 w-2.5 shrink-0 rounded-sm"
        style={{ backgroundColor: color }}
      />
      <span className="truncate">{name}</span>
    </span>
  );
}
