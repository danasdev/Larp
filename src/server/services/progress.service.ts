import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import type { ModuleStatus } from "@/lib/domain/enums";
import { percent } from "@/lib/utils";

import { evaluateAchievements } from "./achievement.service";
import { logActivity } from "./activity.service";
import { notify } from "./notification.service";
import { grantXp } from "./xp.service";

/**
 * Progresso da trilha.
 *
 * O percentual de um módulo considera três frentes, com peso igual por item:
 *   - conteúdos marcados como concluídos;
 *   - questões respondidas corretamente (ao menos uma vez);
 *   - desafios com entrega registrada (status diferente de rascunho).
 *
 * Desafios entram pela entrega, e não pela aprovação, para que o avanço do
 * participante não fique parado esperando a avaliação de um administrador.
 */

export type ModuleTotals = { lessons: number; questions: number; challenges: number };

export type ModuleWithProgress = {
  id: string;
  code: string;
  slug: string;
  title: string;
  summary: string | null;
  objective: string | null;
  icon: string;
  color: string;
  order: number;
  xpReward: number;
  estimatedMinutes: number;
  totals: ModuleTotals;
  done: ModuleTotals;
  progressPercent: number;
  status: ModuleStatus;
  isUnlocked: boolean;
};

function computeStatus(
  progressPercent: number,
  isUnlocked: boolean,
  hasAnyProgress: boolean,
): ModuleStatus {
  if (!isUnlocked) return "LOCKED";
  if (progressPercent >= 100) return "COMPLETED";
  if (hasAnyProgress) return "IN_PROGRESS";
  return "AVAILABLE";
}

/** Trilha completa do participante, com status e progresso por módulo. */
export async function getTrackForUser(userId: string): Promise<ModuleWithProgress[]> {
  const modules = await db.module.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
    include: {
      _count: {
        select: {
          lessons: { where: { published: true } },
          questions: { where: { published: true } },
          challenges: { where: { published: true } },
        },
      },
    },
  });

  if (modules.length === 0) return [];

  const moduleIds = modules.map((mod) => mod.id);

  const membership = await db.teamMember.findUnique({
    where: { userId },
    select: { teamId: true },
  });
  const teamId = membership?.teamId ?? null;

  const [lessonDone, questionDone, submissions, storedProgress] = await Promise.all([
    db.lessonProgress.findMany({
      where: { userId, status: "COMPLETED", lesson: { moduleId: { in: moduleIds } } },
      select: { lesson: { select: { moduleId: true } } },
    }),
    db.questionAttempt.findMany({
      where: { userId, isCorrect: true, question: { moduleId: { in: moduleIds } } },
      distinct: ["questionId"],
      select: { question: { select: { moduleId: true } } },
    }),
    db.challengeSubmission.findMany({
      where: {
        status: { not: "DRAFT" },
        challenge: { moduleId: { in: moduleIds } },
        OR: [{ userId }, ...(teamId ? [{ teamId }] : [])],
      },
      select: { challenge: { select: { moduleId: true } } },
    }),
    db.moduleProgress.findMany({
      where: { userId, moduleId: { in: moduleIds } },
      select: { moduleId: true, manualUnlock: true },
    }),
  ]);

  const countBy = (entries: { moduleId: string | null }[]) => {
    const map = new Map<string, number>();
    for (const entry of entries) {
      if (!entry.moduleId) continue;
      map.set(entry.moduleId, (map.get(entry.moduleId) ?? 0) + 1);
    }
    return map;
  };

  const lessonMap = countBy(lessonDone.map((entry) => entry.lesson));
  const questionMap = countBy(questionDone.map((entry) => entry.question));
  const challengeMap = countBy(submissions.map((entry) => entry.challenge));
  const manualUnlocks = new Set(
    storedProgress.filter((entry) => entry.manualUnlock).map((entry) => entry.moduleId),
  );

  const result: ModuleWithProgress[] = [];
  let previousCompleted = true; // o primeiro módulo sempre abre

  for (const mod of modules) {
    const totals: ModuleTotals = {
      lessons: mod._count.lessons,
      questions: mod._count.questions,
      challenges: mod._count.challenges,
    };
    const done: ModuleTotals = {
      lessons: Math.min(lessonMap.get(mod.id) ?? 0, totals.lessons),
      questions: Math.min(questionMap.get(mod.id) ?? 0, totals.questions),
      challenges: Math.min(challengeMap.get(mod.id) ?? 0, totals.challenges),
    };

    const totalItems = totals.lessons + totals.questions + totals.challenges;
    const doneItems = done.lessons + done.questions + done.challenges;

    // Módulo sem conteúdo publicado ainda não pode ser considerado concluído.
    const progressPercent = totalItems === 0 ? 0 : percent(doneItems, totalItems);

    const isUnlocked =
      mod.unlockRule === "OPEN" || manualUnlocks.has(mod.id) || previousCompleted;

    const status = computeStatus(progressPercent, isUnlocked, doneItems > 0);

    result.push({
      id: mod.id,
      code: mod.code,
      slug: mod.slug,
      title: mod.title,
      summary: mod.summary,
      objective: mod.objective,
      icon: mod.icon,
      color: mod.color,
      order: mod.order,
      xpReward: mod.xpReward,
      estimatedMinutes: mod.estimatedMinutes,
      totals,
      done,
      progressPercent,
      status,
      isUnlocked,
    });

    previousCompleted = status === "COMPLETED";
  }

  return result;
}

export type BootcampProgress = {
  percent: number;
  modulesCompleted: number;
  modulesTotal: number;
  currentModule: ModuleWithProgress | null;
  nextModule: ModuleWithProgress | null;
};

/** Visão consolidada usada na dashboard e no perfil. */
export async function getBootcampProgress(userId: string): Promise<BootcampProgress> {
  const track = await getTrackForUser(userId);

  if (track.length === 0) {
    return {
      percent: 0,
      modulesCompleted: 0,
      modulesTotal: 0,
      currentModule: null,
      nextModule: null,
    };
  }

  const modulesCompleted = track.filter((mod) => mod.status === "COMPLETED").length;

  // Percentual sobre o total de itens da trilha (e não a média dos módulos),
  // para que este número seja idêntico ao agregado calculado no painel
  // administrativo — ver `stats.service.ts`.
  const totalItems = track.reduce(
    (total, mod) =>
      total + mod.totals.lessons + mod.totals.questions + mod.totals.challenges,
    0,
  );
  const doneItems = track.reduce(
    (total, mod) => total + mod.done.lessons + mod.done.questions + mod.done.challenges,
    0,
  );
  const average = percent(doneItems, totalItems);

  const currentModule =
    track.find((mod) => mod.status === "IN_PROGRESS") ??
    track.find((mod) => mod.status === "AVAILABLE") ??
    track.find((mod) => mod.status !== "COMPLETED") ??
    track[track.length - 1];

  const nextModule =
    track.find((mod) => mod.order > (currentModule?.order ?? 0)) ?? null;

  return {
    percent: average,
    modulesCompleted,
    modulesTotal: track.length,
    currentModule: currentModule ?? null,
    nextModule,
  };
}

/** Garante que o participante pode abrir o módulo (usado nas páginas). */
export async function canAccessModule(userId: string, moduleId: string): Promise<boolean> {
  const track = await getTrackForUser(userId);
  return track.some((mod) => mod.id === moduleId && mod.isUnlocked);
}

/**
 * Reavalia o módulo após qualquer avanço e cuida dos efeitos colaterais:
 * marca início/conclusão, concede o XP do módulo uma única vez e notifica.
 */
export async function syncModuleProgress(userId: string, moduleId: string): Promise<void> {
  const track = await getTrackForUser(userId);
  const mod = track.find((entry) => entry.id === moduleId);
  if (!mod) return;

  const existing = await db.moduleProgress.findUnique({
    where: { userId_moduleId: { userId, moduleId } },
  });

  const wasCompleted = existing?.status === "COMPLETED";
  const isCompleted = mod.status === "COMPLETED";

  await db.moduleProgress.upsert({
    where: { userId_moduleId: { userId, moduleId } },
    create: {
      userId,
      moduleId,
      status: mod.status,
      startedAt: new Date(),
      completedAt: isCompleted ? new Date() : null,
    },
    update: {
      status: mod.status,
      startedAt: existing?.startedAt ?? new Date(),
      completedAt: isCompleted ? (existing?.completedAt ?? new Date()) : null,
    },
  });

  if (!existing) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.MODULE_STARTED,
      message: `Iniciou o módulo ${mod.code} — ${mod.title}`,
      metadata: { moduleId },
    });
  }

  if (isCompleted && !wasCompleted) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.MODULE_COMPLETED,
      message: `Concluiu o módulo ${mod.code} — ${mod.title}`,
      metadata: { moduleId },
    });

    await notify({
      userId,
      title: "Módulo concluído",
      body: `${mod.code} — ${mod.title}`,
      kind: "INFO",
      link: "/trilha",
    });

    if (mod.xpReward > 0) {
      await grantXp({
        userId,
        amount: mod.xpReward,
        reason: "MODULE",
        description: `Módulo concluído: ${mod.title}`,
        refType: "mod",
        refId: moduleId,
      });
    }
  }

  await evaluateAchievements(userId);
}

/** Marca acesso a um conteúdo (registra "último acesso"). */
export async function touchLesson(userId: string, lessonId: string): Promise<void> {
  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: { userId, lessonId, status: "IN_PROGRESS", lastAccessAt: new Date() },
    update: { lastAccessAt: new Date() },
  });
}

export async function setLessonCompletion(
  userId: string,
  lessonId: string,
  completed: boolean,
): Promise<{ xpAwarded: number }> {
  const lesson = await db.lesson.findUniqueOrThrow({
    where: { id: lessonId },
    select: { id: true, title: true, moduleId: true, xpReward: true },
  });

  const existing = await db.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
  });

  const wasCompleted = existing?.status === "COMPLETED";

  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: {
      userId,
      lessonId,
      status: completed ? "COMPLETED" : "IN_PROGRESS",
      completedAt: completed ? new Date() : null,
      lastAccessAt: new Date(),
    },
    update: {
      status: completed ? "COMPLETED" : "IN_PROGRESS",
      completedAt: completed ? (existing?.completedAt ?? new Date()) : null,
      lastAccessAt: new Date(),
    },
  });

  let xpAwarded = 0;

  // O XP do conteúdo é concedido apenas na primeira conclusão.
  if (completed && !wasCompleted) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.LESSON_COMPLETED,
      message: `Concluiu o conteúdo "${lesson.title}"`,
      metadata: { lessonId, moduleId: lesson.moduleId },
    });

    if (lesson.xpReward > 0) {
      await grantXp({
        userId,
        amount: lesson.xpReward,
        reason: "LESSON",
        description: `Conteúdo concluído: ${lesson.title}`,
        refType: "lesson",
        refId: lesson.id,
      });
      xpAwarded = lesson.xpReward;
    }
  }

  await syncModuleProgress(userId, lesson.moduleId);

  return { xpAwarded };
}

/** Liberação manual de um módulo por um administrador. */
export async function setManualUnlock(
  userId: string,
  moduleId: string,
  unlocked: boolean,
): Promise<void> {
  await db.moduleProgress.upsert({
    where: { userId_moduleId: { userId, moduleId } },
    create: {
      userId,
      moduleId,
      manualUnlock: unlocked,
      status: unlocked ? "AVAILABLE" : "LOCKED",
    },
    update: { manualUnlock: unlocked },
  });
}
