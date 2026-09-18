import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import type { AttachmentType, SubmissionStatus } from "@/lib/domain/enums";

import { evaluateAchievements } from "./achievement.service";
import { logActivity } from "./activity.service";
import { deleteStoredFile, storeUpload } from "./file.service";
import { notify } from "./notification.service";
import { syncModuleProgress } from "./progress.service";
import type { ActionResult } from "./types";
import { actionError, actionOk } from "./types";
import { grantXp } from "./xp.service";

export type AttachmentInput = {
  type: AttachmentType;
  title?: string | null;
  url?: string | null;
  content?: string | null;
  language?: string | null;
  fileId?: string | null;
};

/** Classifica o anexo enviado pelo tipo real do arquivo. */
function attachmentTypeFor(mimeType: string): AttachmentType {
  if (mimeType.startsWith("image/")) return "IMAGE";
  if (mimeType.startsWith("video/")) return "VIDEO";
  return "FILE";
}

/**
 * Desafios práticos.
 *
 * Desafios individuais têm uma entrega por participante; desafios de equipe
 * têm uma entrega por equipe (qualquer integrante registra e atualiza).
 * A aprovação de um desafio de equipe credita XP a todos os integrantes.
 */

async function resolveTeamId(userId: string): Promise<string | null> {
  const membership = await db.teamMember.findUnique({
    where: { userId },
    select: { teamId: true },
  });

  return membership?.teamId ?? null;
}

/** Lista de desafios já resolvida com o estado do participante. */
export async function getChallengesForUser(userId: string) {
  const teamId = await resolveTeamId(userId);

  const challenges = await db.challenge.findMany({
    where: { published: true },
    orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
    include: {
      module: { select: { id: true, code: true, title: true, slug: true } },
      criteria: { orderBy: { order: "asc" } },
    },
  });

  const submissions = await db.challengeSubmission.findMany({
    where: {
      challengeId: { in: challenges.map((challenge) => challenge.id) },
      OR: [{ userId }, ...(teamId ? [{ teamId }] : [])],
    },
    include: { user: { select: { fullName: true } } },
  });

  return challenges.map((challenge) => {
    const submission =
      challenge.scope === "TEAM"
        ? (submissions.find(
            (entry) => entry.challengeId === challenge.id && entry.teamId === teamId,
          ) ?? null)
        : (submissions.find(
            (entry) => entry.challengeId === challenge.id && entry.userId === userId,
          ) ?? null);

    return { ...challenge, submission };
  });
}

export async function getChallengeDetail(userId: string, slug: string) {
  const challenge = await db.challenge.findUnique({
    where: { slug },
    include: {
      module: { select: { id: true, code: true, title: true, slug: true } },
      criteria: { orderBy: { order: "asc" } },
    },
  });

  if (!challenge || !challenge.published) return null;

  const teamId = await resolveTeamId(userId);

  const submission = await db.challengeSubmission.findFirst({
    where:
      challenge.scope === "TEAM"
        ? { challengeId: challenge.id, teamId: teamId ?? "__sem_equipe__" }
        : { challengeId: challenge.id, userId },
    include: {
      attachments: true,
      scores: true,
      reviewer: { select: { fullName: true } },
      user: { select: { fullName: true } },
      team: { select: { name: true, color: true } },
    },
  });

  return { challenge, submission, teamId };
}

type SaveSubmissionInput = {
  userId: string;
  challengeId: string;
  description: string;
  /** Anexos por link ou texto/código digitado. */
  attachments: AttachmentInput[];
  /** Arquivos recém-enviados do computador. */
  files?: File[];
  /** Arquivos já anexados que devem permanecer nesta nova versão. */
  keepFileIds?: string[];
  /** `false` mantém como rascunho; `true` envia para avaliação. */
  submit: boolean;
};

export async function saveSubmission({
  userId,
  challengeId,
  description,
  attachments,
  files = [],
  keepFileIds = [],
  submit,
}: SaveSubmissionInput): Promise<ActionResult<{ submissionId: string; status: SubmissionStatus }>> {
  const challenge = await db.challenge.findUnique({ where: { id: challengeId } });

  if (!challenge || !challenge.published) {
    return actionError("Desafio não disponível.");
  }

  const teamId = challenge.scope === "TEAM" ? await resolveTeamId(userId) : null;

  if (challenge.scope === "TEAM" && !teamId) {
    return actionError("Este é um desafio de equipe. Entre em uma equipe para participar.");
  }

  const existing = await db.challengeSubmission.findFirst({
    where:
      challenge.scope === "TEAM"
        ? { challengeId, teamId }
        : { challengeId, userId },
  });

  if (existing?.status === "APPROVED" && !challenge.allowResubmission) {
    return actionError("Este desafio já foi aprovado e não aceita novas entregas.");
  }

  const status: SubmissionStatus = submit ? "SUBMITTED" : "DRAFT";
  const isFirstSubmit = submit && existing?.status !== "SUBMITTED";

  // Anexos são reescritos a cada salvamento, então os arquivos que devem
  // sobreviver precisam ser reconstruídos — e os descartados, apagados.
  const previousFileIds = existing
    ? (
        await db.submissionAttachment.findMany({
          where: { submissionId: existing.id, fileId: { not: null } },
          select: { fileId: true },
        })
      ).map((entry) => entry.fileId as string)
    : [];

  const kept = await db.storedFile.findMany({
    where: { id: { in: keepFileIds.filter((id) => previousFileIds.includes(id)) } },
    select: { id: true, name: true, mimeType: true },
  });

  const uploaded: AttachmentInput[] = [];

  for (const file of files) {
    const stored = await storeUpload({ file, scope: "SUBMISSION", uploadedById: userId });

    if (!stored.ok) return actionError(stored.error);

    uploaded.push({
      type: attachmentTypeFor(stored.data.mimeType),
      title: stored.data.name,
      url: stored.data.url,
      fileId: stored.data.id,
    });
  }

  const fileAttachments: AttachmentInput[] = [
    ...kept.map((file) => ({
      type: attachmentTypeFor(file.mimeType),
      title: file.name,
      url: `/api/arquivos/${file.id}`,
      fileId: file.id,
    })),
    ...uploaded,
  ];

  const submission = await db.$transaction(async (tx) => {
    const record = existing
      ? await tx.challengeSubmission.update({
          where: { id: existing.id },
          data: {
            description,
            status,
            submittedAt: submit ? new Date() : existing.submittedAt,
            // Uma nova entrega zera a decisão anterior do avaliador.
            ...(submit ? { reviewedAt: null, reviewerId: null } : {}),
          },
        })
      : await tx.challengeSubmission.create({
          data: {
            challengeId,
            userId,
            teamId,
            description,
            status,
            submittedAt: submit ? new Date() : null,
          },
        });

    await tx.submissionAttachment.deleteMany({ where: { submissionId: record.id } });

    const all = [...fileAttachments, ...attachments];

    if (all.length > 0) {
      await tx.submissionAttachment.createMany({
        data: all.map((attachment) => ({
          submissionId: record.id,
          type: attachment.type,
          title: attachment.title ?? null,
          url: attachment.url ?? null,
          fileId: attachment.fileId ?? null,
          content: attachment.content ?? null,
          language: attachment.language ?? null,
        })),
      });
    }

    return record;
  });

  // Arquivos que o participante removeu desta versão saem do armazenamento.
  const survivors = new Set(fileAttachments.map((entry) => entry.fileId));

  for (const fileId of previousFileIds) {
    if (!survivors.has(fileId)) await deleteStoredFile(fileId);
  }

  if (!existing) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.CHALLENGE_STARTED,
      message: `Iniciou o desafio "${challenge.title}"`,
      metadata: { challengeId },
    });
  }

  if (isFirstSubmit) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.CHALLENGE_SUBMITTED,
      message: `Enviou a entrega do desafio "${challenge.title}"`,
      metadata: { challengeId, teamId },
    });
  }

  if (challenge.moduleId) {
    await syncModuleProgress(userId, challenge.moduleId);
  }

  await evaluateAchievements(userId);

  return actionOk({ submissionId: submission.id, status });
}

type ReviewInput = {
  submissionId: string;
  reviewerId: string;
  status: Extract<SubmissionStatus, "APPROVED" | "CHANGES_REQUESTED" | "UNDER_REVIEW">;
  feedback?: string | null;
  scores?: { criterionId: string; score: number; comment?: string | null }[];
  /** Sobrescreve o XP padrão do desafio, quando informado. */
  xpOverride?: number | null;
};

export async function reviewSubmission({
  submissionId,
  reviewerId,
  status,
  feedback,
  scores = [],
  xpOverride,
}: ReviewInput): Promise<ActionResult<void>> {
  const submission = await db.challengeSubmission.findUnique({
    where: { id: submissionId },
    include: {
      challenge: { select: { id: true, title: true, xpReward: true, moduleId: true, scope: true } },
      team: { select: { id: true, name: true } },
    },
  });

  if (!submission) return actionError("Entrega não encontrada.");

  const average =
    scores.length > 0
      ? scores.reduce((total, entry) => total + entry.score, 0) / scores.length
      : null;

  await db.$transaction(async (tx) => {
    await tx.challengeSubmission.update({
      where: { id: submissionId },
      data: {
        status,
        feedback: feedback ?? null,
        reviewerId,
        reviewedAt: new Date(),
        score: average,
      },
    });

    if (scores.length > 0) {
      await tx.submissionScore.deleteMany({ where: { submissionId } });
      await tx.submissionScore.createMany({
        data: scores.map((entry) => ({
          submissionId,
          criterionId: entry.criterionId,
          score: entry.score,
          comment: entry.comment ?? null,
        })),
      });
    }
  });

  // Quem recebe XP: o autor, ou todos os integrantes num desafio de equipe.
  const recipients =
    submission.challenge.scope === "TEAM" && submission.teamId
      ? (
          await db.teamMember.findMany({
            where: { teamId: submission.teamId },
            select: { userId: true },
          })
        ).map((member) => member.userId)
      : [submission.userId];

  const alreadyAwarded = submission.xpAwarded > 0;
  const xpAmount = xpOverride ?? submission.challenge.xpReward;

  for (const recipientId of recipients) {
    await logActivity({
      userId: recipientId,
      type: ACTIVITY_TYPES.CHALLENGE_REVIEWED,
      message:
        status === "APPROVED"
          ? `Desafio "${submission.challenge.title}" aprovado`
          : `Correção solicitada no desafio "${submission.challenge.title}"`,
      metadata: { submissionId, status },
    });

    await notify({
      userId: recipientId,
      title: "Seu desafio foi avaliado",
      body: `${submission.challenge.title} — ${
        status === "APPROVED" ? "aprovado" : "correção solicitada"
      }`,
      kind: "EVALUATION",
      link: "/desafios",
    });

    if (status === "APPROVED" && !alreadyAwarded && xpAmount > 0) {
      await grantXp({
        userId: recipientId,
        amount: xpAmount,
        reason: "CHALLENGE",
        description: `Desafio aprovado: ${submission.challenge.title}`,
        refType: "challenge",
        refId: submission.challenge.id,
        createdById: reviewerId,
      });
    }

    if (submission.challenge.moduleId) {
      await syncModuleProgress(recipientId, submission.challenge.moduleId);
    }
  }

  if (status === "APPROVED" && !alreadyAwarded && xpAmount > 0) {
    await db.challengeSubmission.update({
      where: { id: submissionId },
      data: { xpAwarded: xpAmount },
    });
  }

  return actionOk();
}

/** Fila de correção da área administrativa. */
export async function getPendingSubmissions(limit?: number) {
  return db.challengeSubmission.findMany({
    where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
    orderBy: { submittedAt: "asc" },
    take: limit,
    include: {
      challenge: { select: { id: true, title: true, slug: true, scope: true, xpReward: true } },
      user: { select: { id: true, fullName: true, avatarUrl: true } },
      team: { select: { id: true, name: true, color: true } },
    },
  });
}

export async function getSubmissionForReview(submissionId: string) {
  return db.challengeSubmission.findUnique({
    where: { id: submissionId },
    include: {
      challenge: { include: { criteria: { orderBy: { order: "asc" } }, module: true } },
      user: { select: { id: true, fullName: true, username: true, avatarUrl: true, course: true } },
      team: { select: { id: true, name: true, color: true } },
      attachments: true,
      scores: true,
      reviewer: { select: { fullName: true } },
    },
  });
}
