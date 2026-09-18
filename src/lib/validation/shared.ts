import { z } from "zod";

/** Campo de texto opcional: strings vazias viram `undefined`. */
export const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .optional();

/** Lista vinda de um formulário (checkbox múltiplo ou campo repetido). */
export const stringList = z.preprocess((value) => {
  if (value === undefined || value === null || value === "") return [];
  return Array.isArray(value) ? value : [value];
}, z.array(z.string().trim().min(1)));

/** Checkbox HTML: presente = "on"/"true". */
export const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

/** Número vindo de `<input type="number">`. */
export const numberField = (min = 0, max = 1_000_000) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z.number().int().min(min).max(max),
  );

export const optionalNumberField = (min = 0, max = 1_000_000) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z.number().int().min(min).max(max).optional(),
  );

/** Data opcional vinda de `<input type="datetime-local">`. */
export const optionalDate = z.preprocess((value) => {
  if (!value || typeof value !== "string") return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}, z.date().optional());

export const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, { message: "Use uma cor no formato #RRGGBB." });

export const cuid = z.string().min(1, { message: "Identificador inválido." });
