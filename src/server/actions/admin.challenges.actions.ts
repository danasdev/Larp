"use server";

import { revalidatePath } from "next/cache";

import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";
import { challengeSchema, reviewSchema } from "@/lib/validation/platform";
import { reviewSubmission } from "@/server/services/challenge.service";
import { notifyMany } from "@/server/services/notification.service";

import { failure, parseForm, success, zipScores, type FormState } from "./utils";

async function uniqueChallengeSlug(title: string, ignoreId?: string): Promise<string> {
  const root = slugify(title) || "desafio";
  let candidate = root;
  let counter = 2;

  for (;;) {
    const existing = await db.challenge.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || existing.id === ignoreId) return candidate;

    candidate = `${root}-${counter}`;
    counter += 1;
  }
}

export async function saveChallengeAction(
  challengeId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("content.manage");

  const parsed = parseForm(challengeSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { moduleId, criteriaLabels, ...data } = parsed.data;

  const wasPublished = challengeId
    ? ((await db.challenge.findUnique({
        where: { id: challengeId },
        select: { published: true },
      })) ?? { published: false }).published
    : false;

  const record = await db.$transaction(async (tx) => {
    const challenge = challengeId
      ? await tx.challenge.update({
          where: { id: challengeId },
          data: { ...data, moduleId: moduleId || null },
        })
      : await tx.challenge.create({
          data: {
            ...data,
            moduleId: moduleId || null,
            slug: await uniqueChallengeSlug(data.title),
          },
        });

    const labels = criteriaLabels.filter(Boolean);

    // Critérios já pontuados não são apagados, para não perder avaliações.
    const scored = await tx.submissionScore.findMany({
      where: { criterion: { challengeId: challenge.id } },
      select: { criterionId: true },
    });
    const protectedIds = new Set(scored.map((entry) => entry.criterionId));

    await tx.challengeCriterion.deleteMany({
      where: { challengeId: challenge.id, id: { notIn: [...protectedIds] } },
    });

    if (labels.length > 0) {
      await tx.challengeCriterion.createMany({
        data: labels.map((label, index) => ({
          challengeId: challenge.id,
          label,
          order: index,
        })),
      });
    }

    return challenge;
  });

  // Publicação nova dispara notificação para os participantes.
  if (data.published && !wasPublished) {
    const participants = await db.user.findMany({
      where: { role: "PARTICIPANT", active: true },
      select: { id: true },
    });

    await notifyMany(
      participants.map((participant) => participant.id),
      {
        title: "Novo desafio disponível",
        body: record.title,
        kind: "CHALLENGE",
        link: `/desafios/${record.slug}`,
      },
    );
  }

  revalidatePath("/admin/desafios");
  revalidatePath("/desafios");

  return success(challengeId ? "Desafio atualizado." : "Desafio criado.");
}

export async function deleteChallengeAction(challengeId: string): Promise<FormState> {
  await requirePermission("content.manage");

  await db.challenge.delete({ where: { id: challengeId } });

  revalidatePath("/admin/desafios");
  revalidatePath("/desafios");

  return success("Desafio excluído.");
}

export async function reviewSubmissionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const reviewer = await requirePermission("challenges.review");

  const parsed = parseForm(reviewSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { submissionId, status, feedback, xpOverride, criterionIds, criterionScores } = parsed.data;

  const result = await reviewSubmission({
    submissionId,
    reviewerId: reviewer.id,
    status,
    feedback: feedback ?? null,
    scores: zipScores(criterionIds, criterionScores),
    xpOverride: xpOverride ?? null,
  });

  if (!result.ok) return failure(result.error);

  revalidatePath("/admin/entregas");
  revalidatePath("/admin");
  revalidatePath("/desafios");

  return success(
    status === "APPROVED" ? "Entrega aprovada." : "Retorno enviado ao participante.",
  );
}
