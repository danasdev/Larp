import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import type { AchievementCondition } from "@/lib/domain/enums";

import { logActivity } from "./activity.service";
import { notify } from "./notification.service";
import { grantXp } from "./xp.service";

/** Contadores usados para avaliar as condições de conquista. */
type ProgressCounters = {
  lessonsCompleted: number;
  questionsCorrect: number;
  modulesCompleted: number;
  challengesApproved: number;
  submissions: number;
  hasTeam: boolean;
  xp: number;
};

async function collectCounters(userId: string): Promise<ProgressCounters> {
  const membership = await db.teamMember.findUnique({
    where: { userId },
    select: { teamId: true },
  });

  const teamId = membership?.teamId ?? null;

  const [user, lessonsCompleted, correctQuestions, modulesCompleted, approved, submissions] =
    await Promise.all([
      db.user.findUniqueOrThrow({ where: { id: userId }, select: { xp: true } }),
      db.lessonProgress.count({ where: { userId, status: "COMPLETED" } }),
      // Conta questões distintas acertadas, não tentativas.
      db.questionAttempt.groupBy({
        by: ["questionId"],
        where: { userId, isCorrect: true },
      }),
      db.moduleProgress.count({ where: { userId, status: "COMPLETED" } }),
      db.challengeSubmission.count({
        where: {
          status: "APPROVED",
          OR: [{ userId }, ...(teamId ? [{ teamId }] : [])],
        },
      }),
      db.challengeSubmission.count({
        where: { userId, status: { not: "DRAFT" } },
      }),
    ]);

  return {
    lessonsCompleted,
    questionsCorrect: correctQuestions.length,
    modulesCompleted,
    challengesApproved: approved,
    submissions,
    hasTeam: Boolean(teamId),
    xp: user.xp,
  };
}

function meetsCondition(
  type: string,
  value: number,
  counters: ProgressCounters,
): boolean {
  const threshold = Math.max(1, value);

  switch (type as AchievementCondition) {
    case "LESSONS_COMPLETED":
      return counters.lessonsCompleted >= threshold;
    case "QUESTIONS_CORRECT":
      return counters.questionsCorrect >= threshold;
    case "MODULES_COMPLETED":
      return counters.modulesCompleted >= threshold;
    case "CHALLENGES_APPROVED":
      return counters.challengesApproved >= threshold;
    case "FIRST_SUBMISSION":
      return counters.submissions >= threshold;
    case "TEAM_JOINED":
      return counters.hasTeam;
    case "XP_THRESHOLD":
      return counters.xp >= threshold;
    case "MANUAL":
    default:
      return false;
  }
}

export type UnlockedAchievement = {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
};

/**
 * Avalia todas as conquistas automáticas e desbloqueia as satisfeitas.
 *
 * Chamada após qualquer evento que mude progresso (aula, questão, módulo,
 * entrega avaliada, entrada em equipe). É idempotente: `UserAchievement`
 * tem chave única `[userId, achievementId]`.
 */
export async function evaluateAchievements(userId: string): Promise<UnlockedAchievement[]> {
  const candidates = await db.achievement.findMany({
    where: { active: true, conditionType: { not: "MANUAL" } },
    orderBy: { order: "asc" },
  });

  if (candidates.length === 0) return [];

  const unlockedKeys = new Set(
    (
      await db.userAchievement.findMany({
        where: { userId },
        select: { achievement: { select: { key: true } } },
      })
    ).map((entry) => entry.achievement.key),
  );

  const pending = candidates.filter((achievement) => !unlockedKeys.has(achievement.key));
  if (pending.length === 0) return [];

  const counters = await collectCounters(userId);
  const unlocked: UnlockedAchievement[] = [];

  for (const achievement of pending) {
    if (!meetsCondition(achievement.conditionType, achievement.conditionValue, counters)) {
      continue;
    }

    try {
      await db.userAchievement.create({ data: { userId, achievementId: achievement.id } });
    } catch {
      // Corrida entre duas ações simultâneas: a conquista já foi concedida.
      continue;
    }

    unlocked.push({
      id: achievement.id,
      key: achievement.key,
      name: achievement.name,
      description: achievement.description,
      icon: achievement.icon,
      xpReward: achievement.xpReward,
    });

    await Promise.all([
      logActivity({
        userId,
        type: ACTIVITY_TYPES.ACHIEVEMENT_UNLOCKED,
        message: `Conquista desbloqueada: ${achievement.name}`,
        metadata: { achievementKey: achievement.key },
      }),
      notify({
        userId,
        title: "Você desbloqueou uma conquista",
        body: achievement.name,
        kind: "ACHIEVEMENT",
        link: "/conquistas",
      }),
    ]);

    if (achievement.xpReward > 0) {
      await grantXp({
        userId,
        amount: achievement.xpReward,
        reason: "ACHIEVEMENT",
        description: `Conquista: ${achievement.name}`,
        refType: "achievement",
        refId: achievement.id,
        skipAchievementCheck: true,
      });
    }
  }

  return unlocked;
}

/** Concessão manual por um administrador. */
export async function grantAchievement(
  userId: string,
  achievementId: string,
  grantedById: string,
): Promise<boolean> {
  const achievement = await db.achievement.findUnique({ where: { id: achievementId } });
  if (!achievement) return false;

  const existing = await db.userAchievement.findUnique({
    where: { userId_achievementId: { userId, achievementId } },
  });
  if (existing) return false;

  await db.userAchievement.create({ data: { userId, achievementId, grantedById } });

  await Promise.all([
    logActivity({
      userId,
      type: ACTIVITY_TYPES.ACHIEVEMENT_UNLOCKED,
      message: `Conquista concedida: ${achievement.name}`,
      metadata: { achievementKey: achievement.key, manual: true },
    }),
    notify({
      userId,
      title: "Você desbloqueou uma conquista",
      body: achievement.name,
      kind: "ACHIEVEMENT",
      link: "/conquistas",
    }),
  ]);

  if (achievement.xpReward > 0) {
    await grantXp({
      userId,
      amount: achievement.xpReward,
      reason: "ACHIEVEMENT",
      description: `Conquista: ${achievement.name}`,
      refType: "achievement",
      refId: achievement.id,
      createdById: grantedById,
      skipAchievementCheck: true,
    });
  }

  return true;
}

export async function revokeAchievement(userId: string, achievementId: string): Promise<void> {
  await db.userAchievement.deleteMany({ where: { userId, achievementId } });
}

/** Catálogo completo com marcação do que o participante já desbloqueou. */
export async function getAchievementsForUser(userId: string) {
  const [achievements, unlocked] = await Promise.all([
    db.achievement.findMany({
      where: { active: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
    db.userAchievement.findMany({ where: { userId } }),
  ]);

  const unlockedMap = new Map(unlocked.map((entry) => [entry.achievementId, entry.unlockedAt]));

  return achievements.map((achievement) => ({
    ...achievement,
    unlockedAt: unlockedMap.get(achievement.id) ?? null,
    isUnlocked: unlockedMap.has(achievement.id),
  }));
}
