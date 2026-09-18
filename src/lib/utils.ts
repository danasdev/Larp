import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ------------------------------------------------------------------- números

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Percentual inteiro seguro (0–100), tolerante a total zero. */
export function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return clamp(Math.round((part / total) * 100), 0, 100);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value);
}

// ---------------------------------------------------------------------- datas

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return dateFormatter.format(new Date(value));
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return dateTimeFormatter.format(new Date(value));
}

/** "há 3 dias", "em 2 horas" — sem dependência de locale externo. */
export function formatRelative(value: Date | string | null | undefined): string {
  if (!value) return "—";

  const target = new Date(value).getTime();
  const diffSeconds = Math.round((target - Date.now()) / 1000);
  const absolute = Math.abs(diffSeconds);

  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["second", 60],
    ["minute", 60],
    ["hour", 24],
    ["day", 7],
    ["week", 4.34524],
    ["month", 12],
    ["year", Number.POSITIVE_INFINITY],
  ];

  const formatter = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

  let value_ = diffSeconds;
  for (const [unit, size] of units) {
    if (Math.abs(value_) < size || unit === "year") {
      return formatter.format(Math.round(value_), unit);
    }
    value_ /= size;
  }

  return formatter.format(Math.round(absolute), "day");
}

/** Prazo relativo com tom, usado nos cards de desafio. */
export function describeDeadline(dueAt: Date | string | null | undefined): {
  label: string;
  tone: "neutral" | "warning" | "danger";
} {
  if (!dueAt) return { label: "Sem prazo definido", tone: "neutral" };

  const target = new Date(dueAt).getTime();
  const diffHours = (target - Date.now()) / 36e5;

  if (diffHours < 0) return { label: `Prazo encerrado ${formatRelative(dueAt)}`, tone: "danger" };
  if (diffHours < 24) return { label: `Termina ${formatRelative(dueAt)}`, tone: "danger" };
  if (diffHours < 72) return { label: `Termina ${formatRelative(dueAt)}`, tone: "warning" };

  return { label: `Prazo ${formatDate(dueAt)}`, tone: "neutral" };
}

// --------------------------------------------------------------------- texto

export function greeting(date = new Date()): string {
  const hour = date.getHours();

  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Normalização usada na correção de respostas curtas. */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,;:!?]+$/g, "")
    .trim();
}

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

export function truncate(value: string, max = 140): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

// --------------------------------------------------------------------- cores

/** Converte uma cor hex em `rgba()` — usado para fundos suaves de equipe. */
export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;

  const int = Number.parseInt(full, 16);

  if (Number.isNaN(int)) return `rgba(245, 179, 1, ${alpha})`;

  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
