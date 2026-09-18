import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import type { XPReason } from "@/lib/domain/enums";

import { logActivity } from "./activity.service";
import { getLevelTiers, resolveLevel } from "./level.service";
import { notify } from "./notification.service";

type GrantXpInput = {
  userId: string;
  amount: number;
  reason: XPReason;
  description: string;
  refType?: string;
  refId?: string;
  createdById?: string;
  /**
   * Evita recursão quando o XP vem da própria concessão de uma conquista.
   */
  skipAchievementCheck?: boolean;
};

export type GrantXpResult = {
  totalXp: number;
  leveledUp: boolean;
  newLevelName: string | null;
};

/**
 * Concede (ou desconta) XP.
 *
 * Cada movimentação vira uma linha em `XPTransaction` — o saldo em
 * `User.xp` é apenas a soma denormalizada, atualizada na mesma transação.
 * Isso mantém o histórico auditável e permite ajustes manuais rastreáveis.
 */
export async function grantXp({
  userId,
  amount,
  reason,
  description,
  refType,
  refId,
  createdById,
  skipAchievementCheck = false,
}: GrantXpInput): Promise<GrantXpResult> {
  if (amount === 0) {
    const current = await db.user.findUnique({ where: { id: userId }, select: { xp: true } });
    return { totalXp: current?.xp ?? 0, leveledUp: false, newLevelName: null };
  }

  const tiers = await getLevelTiers();

  const { previousXp, totalXp } = await db.$transaction(async (tx) => {
    const before = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { xp: true },
    });

    await tx.xPTransaction.create({
      data: { userId, amount, reason, description, refType, refId, createdById },
    });

    // Impede saldo negativo mesmo em ajustes manuais agressivos.
    const nextXp = Math.max(0, before.xp + amount);

    await tx.user.update({ where: { id: userId }, data: { xp: nextXp } });

    return { previousXp: before.xp, totalXp: nextXp };
  });

  const before = resolveLevel(previousXp, tiers);
  const after = resolveLevel(totalXp, tiers);
  const leveledUp = after.level > before.level;

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.XP_GRANTED,
    message:
      amount > 0 ? `+${amount} XP — ${description}` : `${amount} XP — ${description}`,
    metadata: { amount, reason, refType, refId },
  });

  if (leveledUp) {
    await notify({
      userId,
      title: `Novo nível: ${after.name}`,
      body: `Você alcançou o nível ${after.level} da trilha da LARP.`,
      kind: "XP",
      link: "/perfil",
    });
  }

  if (!skipAchievementCheck) {
    const { evaluateAchievements } = await import("./achievement.service");
    await evaluateAchievements(userId);
  }

  return { totalXp, leveledUp, newLevelName: leveledUp ? after.name : null };
}

/**
 * Recalcula `User.xp` a partir do livro-razão.
 * Útil após correções manuais em massa ou importação de dados.
 */
export async function recalculateUserXp(userId: string): Promise<number> {
  const aggregate = await db.xPTransaction.aggregate({
    where: { userId },
    _sum: { amount: true },
  });

  const total = Math.max(0, aggregate._sum.amount ?? 0);
  await db.user.update({ where: { id: userId }, data: { xp: total } });

  return total;
}

export async function getXpHistory(userId: string, limit = 50) {
  return db.xPTransaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { createdBy: { select: { fullName: true } } },
  });
}

/** XP somado dos integrantes — usado no ranking de equipes. */
export async function getTeamXp(teamId: string): Promise<number> {
  const members = await db.teamMember.findMany({
    where: { teamId },
    select: { user: { select: { xp: true } } },
  });

  return members.reduce((total, member) => total + member.user.xp, 0);
}
