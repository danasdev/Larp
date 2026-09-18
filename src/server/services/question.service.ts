import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import { parseStringList } from "@/lib/json";
import { normalizeAnswer } from "@/lib/utils";

import { logActivity } from "./activity.service";
import { syncModuleProgress } from "./progress.service";
import type { ActionResult } from "./types";
import { actionError, actionOk } from "./types";
import { grantXp } from "./xp.service";

export type AnswerInput = {
  optionId?: string | null;
  answerBoolean?: boolean | null;
  answerText?: string | null;
};

export type AnswerFeedback = {
  isCorrect: boolean;
  explanation: string | null;
  xpAwarded: number;
  correctOptionId: string | null;
  attemptNumber: number;
};

/**
 * Corrige a resposta, registra a tentativa e devolve o feedback.
 *
 * Todas as tentativas ficam gravadas — inclusive as erradas — porque o
 * processo seletivo valoriza a evolução, não só o acerto. O XP, porém,
 * é creditado apenas no primeiro acerto de cada questão.
 */
export async function answerQuestion(
  userId: string,
  questionId: string,
  answer: AnswerInput,
): Promise<ActionResult<AnswerFeedback>> {
  const question = await db.question.findUnique({
    where: { id: questionId },
    include: { options: true, module: { select: { id: true, published: true } } },
  });

  if (!question || !question.published || !question.module.published) {
    return actionError("Questão não disponível.");
  }

  let isCorrect = false;
  let correctOptionId: string | null = null;

  switch (question.type) {
    case "MULTIPLE_CHOICE": {
      const chosen = question.options.find((option) => option.id === answer.optionId);
      correctOptionId = question.options.find((option) => option.isCorrect)?.id ?? null;

      if (!chosen) return actionError("Selecione uma alternativa.");
      isCorrect = chosen.isCorrect;
      break;
    }

    case "TRUE_FALSE": {
      if (answer.answerBoolean === null || answer.answerBoolean === undefined) {
        return actionError("Selecione verdadeiro ou falso.");
      }
      isCorrect = answer.answerBoolean === question.correctBoolean;
      break;
    }

    case "SHORT_ANSWER": {
      const text = (answer.answerText ?? "").trim();
      if (!text) return actionError("Escreva sua resposta.");

      const accepted = parseStringList(question.acceptedAnswers).map(normalizeAnswer);
      isCorrect = accepted.includes(normalizeAnswer(text));
      break;
    }

    default:
      return actionError("Tipo de questão não suportado.");
  }

  const previousAttempts = await db.questionAttempt.findMany({
    where: { userId, questionId },
    select: { isCorrect: true },
  });

  const alreadyCorrect = previousAttempts.some((attempt) => attempt.isCorrect);
  const attemptNumber = previousAttempts.length + 1;
  const xpAwarded = isCorrect && !alreadyCorrect ? question.xpReward : 0;

  await db.questionAttempt.create({
    data: {
      questionId,
      userId,
      selectedOptionId: question.type === "MULTIPLE_CHOICE" ? (answer.optionId ?? null) : null,
      answerBoolean: question.type === "TRUE_FALSE" ? (answer.answerBoolean ?? null) : null,
      answerText: question.type === "SHORT_ANSWER" ? (answer.answerText ?? null) : null,
      isCorrect,
      xpAwarded,
      attemptNumber,
    },
  });

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.QUESTION_ANSWERED,
    message: isCorrect ? "Acertou uma questão" : "Respondeu uma questão",
    metadata: { questionId, isCorrect, attemptNumber, moduleId: question.moduleId },
  });

  if (xpAwarded > 0) {
    await grantXp({
      userId,
      amount: xpAwarded,
      reason: "QUESTION",
      description: "Questão respondida corretamente",
      refType: "question",
      refId: questionId,
    });
  }

  await syncModuleProgress(userId, question.moduleId);

  return actionOk({
    isCorrect,
    explanation: question.explanation,
    xpAwarded,
    correctOptionId,
    attemptNumber,
  });
}

/** Questões de um módulo com o estado do participante em cada uma. */
export async function getQuestionsForUser(userId: string, moduleId: string) {
  const questions = await db.question.findMany({
    where: { moduleId, published: true },
    orderBy: { order: "asc" },
    include: { options: { orderBy: { order: "asc" } } },
  });

  if (questions.length === 0) return [];

  const attempts = await db.questionAttempt.findMany({
    where: { userId, questionId: { in: questions.map((question) => question.id) } },
    orderBy: { createdAt: "desc" },
  });

  return questions.map((question) => {
    const own = attempts.filter((attempt) => attempt.questionId === question.id);
    const solved = own.some((attempt) => attempt.isCorrect);

    return {
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      difficulty: question.difficulty,
      xpReward: question.xpReward,
      // A resposta correta nunca é enviada ao cliente antes de ser resolvida.
      explanation: solved ? question.explanation : null,
      options: question.options.map((option) => ({
        id: option.id,
        text: option.text,
        isCorrect: solved ? option.isCorrect : undefined,
      })),
      solved,
      attempts: own.length,
      lastAttempt: own[0] ?? null,
    };
  });
}

export type QuestionSummary = {
  total: number;
  solved: number;
  attempts: number;
  accuracy: number;
};

export async function getQuestionSummary(userId: string): Promise<QuestionSummary> {
  const [total, attempts, solved] = await Promise.all([
    db.question.count({ where: { published: true, module: { published: true } } }),
    db.questionAttempt.count({ where: { userId } }),
    db.questionAttempt.findMany({
      where: { userId, isCorrect: true },
      distinct: ["questionId"],
      select: { questionId: true },
    }),
  ]);

  const correctAttempts = await db.questionAttempt.count({ where: { userId, isCorrect: true } });

  return {
    total,
    solved: solved.length,
    attempts,
    accuracy: attempts === 0 ? 0 : Math.round((correctAttempts / attempts) * 100),
  };
}
