import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";

/**
 * Níveis progressivos.
 *
 * As faixas vivem na tabela `LevelTier` e são editáveis pelo administrador;
 * a lista abaixo é apenas o fallback usado antes do seed rodar.
 */

export const DEFAULT_LEVEL_TIERS = [
  { level: 1, name: "Iniciante", minXp: 0, icon: "sprout" },
  { level: 2, name: "Explorador", minXp: 150, icon: "compass" },
  { level: 3, name: "Maker", minXp: 400, icon: "wrench" },
  { level: 4, name: "Desenvolvedor", minXp: 800, icon: "code" },
  { level: 5, name: "Integrador", minXp: 1300, icon: "workflow" },
  { level: 6, name: "Roboticista", minXp: 2000, icon: "bot" },
] as const;

export type LevelTier = {
  level: number;
  name: string;
  minXp: number;
  icon: string | null;
  color: string;
};

export type LevelInfo = {
  level: number;
  name: string;
  icon: string | null;
  color: string;
  /** XP acumulado dentro da faixa atual. */
  xpIntoLevel: number;
  /** XP necessário para atravessar a faixa atual (null no nível máximo). */
  xpForNextLevel: number | null;
  /** XP total necessário para o próximo nível (null no nível máximo). */
  nextLevelAtXp: number | null;
  nextLevelName: string | null;
  progressPercent: number;
  isMaxLevel: boolean;
};

export const getLevelTiers = cache(async (): Promise<LevelTier[]> => {
  const tiers = await db.levelTier.findMany({ orderBy: { minXp: "asc" } });

  if (tiers.length > 0) {
    return tiers.map(({ level, name, minXp, icon, color }) => ({
      level,
      name,
      minXp,
      icon,
      color,
    }));
  }

  return DEFAULT_LEVEL_TIERS.map((tier) => ({ ...tier, color: "#F5B301" }));
});

/** Calcula nível e progresso a partir do XP, sem consultar o banco. */
export function resolveLevel(xp: number, tiers: LevelTier[]): LevelInfo {
  const ordered = [...tiers].sort((a, b) => a.minXp - b.minXp);
  const safeXp = Math.max(0, xp);

  let currentIndex = 0;
  for (let index = 0; index < ordered.length; index += 1) {
    if (safeXp >= ordered[index].minXp) currentIndex = index;
  }

  const current = ordered[currentIndex];
  const next = ordered[currentIndex + 1] ?? null;

  if (!next) {
    return {
      level: current.level,
      name: current.name,
      icon: current.icon,
      color: current.color,
      xpIntoLevel: safeXp - current.minXp,
      xpForNextLevel: null,
      nextLevelAtXp: null,
      nextLevelName: null,
      progressPercent: 100,
      isMaxLevel: true,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const into = safeXp - current.minXp;

  return {
    level: current.level,
    name: current.name,
    icon: current.icon,
    color: current.color,
    xpIntoLevel: into,
    xpForNextLevel: span,
    nextLevelAtXp: next.minXp,
    nextLevelName: next.name,
    progressPercent: Math.min(100, Math.round((into / span) * 100)),
    isMaxLevel: false,
  };
}

export async function getLevelInfo(xp: number): Promise<LevelInfo> {
  return resolveLevel(xp, await getLevelTiers());
}
