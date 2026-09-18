/**
 * Helpers de (de)serialização.
 *
 * O SQLite não possui tipo JSON nativo no Prisma, então campos estruturados
 * são persistidos como `String`. Estes helpers concentram a conversão para
 * que a troca por colunas `Json` (PostgreSQL) fique isolada num único lugar.
 */

export function parseStringList(value: string | null | undefined): string[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {
    // Tolerante a valores legados salvos como "a, b, c"
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

export function serializeStringList(value: string[] | null | undefined): string | null {
  if (!value || value.length === 0) return null;
  return JSON.stringify(value.map((item) => item.trim()).filter(Boolean));
}

export function parseMetadata(value: string | null | undefined): Record<string, unknown> {
  if (!value) return {};

  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return {};
  }

  return {};
}

export function serializeMetadata(value: Record<string, unknown> | null | undefined): string | null {
  if (!value || Object.keys(value).length === 0) return null;
  return JSON.stringify(value);
}
