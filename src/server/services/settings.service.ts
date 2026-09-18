import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";

/**
 * Configurações globais editáveis pelo administrador.
 * Guardadas como pares chave/valor para evoluir sem migrations.
 */

export type AppSettings = {
  bootcampName: string;
  rankingEnabled: boolean;
  rankingVisibleToParticipants: boolean;
  /** Exibe posições numeradas; desligado, mostra apenas a evolução de cada um. */
  rankingShowPositions: boolean;
  registrationOpen: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  bootcampName: "Bootcamp LARP",
  rankingEnabled: true,
  rankingVisibleToParticipants: true,
  rankingShowPositions: true,
  registrationOpen: true,
};

export const getSettings = cache(async (): Promise<AppSettings> => {
  const rows = await db.appSetting.findMany();
  const map = new Map(rows.map((row) => [row.key, row.value]));

  const readBoolean = (key: keyof AppSettings, fallback: boolean) => {
    const value = map.get(key);
    return value === undefined ? fallback : value === "true";
  };

  return {
    bootcampName: map.get("bootcampName") ?? DEFAULT_SETTINGS.bootcampName,
    rankingEnabled: readBoolean("rankingEnabled", DEFAULT_SETTINGS.rankingEnabled),
    rankingVisibleToParticipants: readBoolean(
      "rankingVisibleToParticipants",
      DEFAULT_SETTINGS.rankingVisibleToParticipants,
    ),
    rankingShowPositions: readBoolean(
      "rankingShowPositions",
      DEFAULT_SETTINGS.rankingShowPositions,
    ),
    registrationOpen: readBoolean("registrationOpen", DEFAULT_SETTINGS.registrationOpen),
  };
});

export async function updateSettings(values: Partial<AppSettings>): Promise<void> {
  const entries = Object.entries(values).filter(([, value]) => value !== undefined);

  await db.$transaction(
    entries.map(([key, value]) =>
      db.appSetting.upsert({
        where: { key },
        create: { key, value: String(value) },
        update: { value: String(value) },
      }),
    ),
  );
}
