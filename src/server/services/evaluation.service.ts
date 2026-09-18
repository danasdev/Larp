import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import type { EvaluationContext } from "@/lib/domain/enums";

import { logActivity } from "./activity.service";
import { notify } from "./notification.service";
import type { ActionResult } from "./types";
import { actionError, actionOk } from "./types";

/**
 * Avaliação qualitativa do participante.
 *
 * Deliberadamente separada do XP: o XP é gamificação, a avaliação é o
 * instrumento do processo seletivo. Uma pessoa pode ter XP alto e avaliação
 * fraca — e o contrário também.
 */

export type EvaluationScoreInput = { criterionId: string; score: number };

type SaveEvaluationInput = {
  userId: string;
  evaluatorId: string;
  context: EvaluationContext;
  note?: string | null;
  scores: EvaluationScoreInput[];
};

export async function saveEvaluation({
  userId,
  evaluatorId,
  context,
  note,
  scores,
}: SaveEvaluationInput): Promise<ActionResult<{ evaluationId: string }>> {
  if (scores.length === 0) {
    return actionError("Informe ao menos um critério avaliado.");
  }

  if (scores.some((entry) => entry.score < 1 || entry.score > 5)) {
    return actionError("As notas devem estar entre 1 e 5.");
  }

  const average = scores.reduce((total, entry) => total + entry.score, 0) / scores.length;

  const evaluation = await db.$transaction(async (tx) => {
    const record = await tx.evaluation.create({
      data: { userId, evaluatorId, context, note: note ?? null, average },
    });

    await tx.evaluationScore.createMany({
      data: scores.map((entry) => ({
        evaluationId: record.id,
        criterionId: entry.criterionId,
        score: entry.score,
      })),
    });

    return record;
  });

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.EVALUATION_RECEIVED,
    message: `Recebeu uma avaliação (média ${average.toFixed(1)})`,
    metadata: { evaluationId: evaluation.id, context },
  });

  await notify({
    userId,
    title: "Você recebeu uma nova avaliação",
    body: "Acesse seu perfil para ver as observações da organização.",
    kind: "EVALUATION",
    link: "/perfil",
  });

  return actionOk({ evaluationId: evaluation.id });
}

export async function getEvaluationsForUser(userId: string) {
  return db.evaluation.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      evaluator: { select: { fullName: true } },
      scores: { include: { criterion: true } },
    },
  });
}

export type CriterionAverage = {
  criterionId: string;
  key: string;
  label: string;
  average: number;
  count: number;
};

/** Média por critério — base do painel "Avaliação" do candidato. */
export async function getCriteriaAverages(userId: string): Promise<CriterionAverage[]> {
  const criteria = await db.evaluationCriterion.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });

  const scores = await db.evaluationScore.findMany({
    where: { evaluation: { userId } },
    select: { criterionId: true, score: true },
  });

  return criteria.map((criterion) => {
    const own = scores.filter((entry) => entry.criterionId === criterion.id);
    const average =
      own.length === 0 ? 0 : own.reduce((total, entry) => total + entry.score, 0) / own.length;

    return {
      criterionId: criterion.id,
      key: criterion.key,
      label: criterion.label,
      average: Number(average.toFixed(1)),
      count: own.length,
    };
  });
}

export async function getActiveCriteria() {
  return db.evaluationCriterion.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function addParticipantNote(
  userId: string,
  authorId: string,
  body: string,
): Promise<void> {
  await db.participantNote.create({ data: { userId, authorId, body } });
}

export async function getParticipantNotes(userId: string) {
  return db.participantNote.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { fullName: true } } },
  });
}
