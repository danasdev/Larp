"use server";

import { revalidatePath } from "next/cache";

import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import { PARTICIPANT_STATUS_LABELS, type ParticipantStatus } from "@/lib/domain/enums";
import {
  cohortSchema,
  evaluationSchema,
  participantNoteSchema,
  participantUpdateSchema,
  xpAdjustSchema,
} from "@/lib/validation/platform";
import { logActivity } from "@/server/services/activity.service";
import { addParticipantNote, saveEvaluation } from "@/server/services/evaluation.service";
import { deleteStoredFile } from "@/server/services/file.service";
import { notify } from "@/server/services/notification.service";
import { grantXp } from "@/server/services/xp.service";

import { failure, parseForm, success, zipScores, type FormState } from "./utils";

// ------------------------------------------------------------- participantes

export async function updateParticipantAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requirePermission("participants.manage");

  const parsed = parseForm(participantUpdateSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { userId, cohortId, ...data } = parsed.data;

  const before = await db.user.findUnique({
    where: { id: userId },
    select: { status: true, cohortId: true, email: true },
  });

  if (!before) return failure("Participante não encontrado.");

  if (data.email !== before.email) {
    const taken = await db.user.findFirst({
      where: { email: data.email, id: { not: userId } },
      select: { id: true },
    });
    if (taken) return failure("Este e-mail já pertence a outro usuário.");
  }

  await db.user.update({
    where: { id: userId },
    data: { ...data, cohortId: cohortId || null },
  });

  if (before.status !== data.status) {
    const label = PARTICIPANT_STATUS_LABELS[data.status as ParticipantStatus];

    await logActivity({
      userId,
      type: ACTIVITY_TYPES.STATUS_CHANGED,
      message: `Status alterado para "${label}"`,
      metadata: { from: before.status, to: data.status, actorId: admin.id },
    });

    await notify({
      userId,
      title: "Seu status no processo foi atualizado",
      body: label,
      kind: "INFO",
      link: "/perfil",
    });
  }

  if ((before.cohortId ?? null) !== (cohortId || null)) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.COHORT_CHANGED,
      message: "Turma alterada pela organização",
      metadata: { from: before.cohortId, to: cohortId || null, actorId: admin.id },
    });
  }

  revalidatePath("/admin/participantes");
  revalidatePath(`/admin/participantes/${userId}`);

  return success("Participante atualizado.");
}

export async function updateParticipantStatusAction(
  userId: string,
  status: string,
): Promise<FormState> {
  const admin = await requirePermission("participants.manage");

  if (!(status in PARTICIPANT_STATUS_LABELS)) {
    return failure("Status inválido.");
  }

  await db.user.update({ where: { id: userId }, data: { status } });

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.STATUS_CHANGED,
    message: `Status alterado para "${PARTICIPANT_STATUS_LABELS[status as ParticipantStatus]}"`,
    metadata: { to: status, actorId: admin.id },
  });

  revalidatePath("/admin/participantes");
  revalidatePath("/admin/processo-seletivo");

  return success("Status atualizado.");
}

export async function adjustXpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requirePermission("xp.adjust");

  const parsed = parseForm(xpAdjustSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { userId, amount, description } = parsed.data;

  await grantXp({
    userId,
    amount,
    reason: amount > 0 ? "MANUAL" : "ADJUSTMENT",
    description,
    createdById: admin.id,
  });

  revalidatePath(`/admin/participantes/${userId}`);
  revalidatePath("/admin/participantes");

  return success(`${amount > 0 ? "+" : ""}${amount} XP registrado.`);
}

/**
 * Remove definitivamente um participante.
 *
 * O cascade do banco leva junto progresso, entregas, presenças, avaliações e
 * histórico. Para desligar alguém sem perder o registro do processo seletivo,
 * o caminho é mudar o status para "Desligado".
 */
export async function deleteParticipantAction(userId: string): Promise<FormState> {
  const admin = await requirePermission("participants.manage");

  if (userId === admin.id) {
    return failure("Você não pode remover a própria conta.");
  }

  const target = await db.user.findUnique({
    where: { id: userId },
    select: { fullName: true, role: true, avatarFileId: true },
  });

  if (!target) return failure("Participante não encontrado.");

  // Impede a plataforma ficar sem ninguém com acesso total.
  if (target.role === "ADMIN") {
    const admins = await db.user.count({ where: { role: "ADMIN", active: true } });

    if (admins <= 1) {
      return failure("Este é o último administrador ativo — promova outro antes de remover.");
    }
  }

  await db.user.delete({ where: { id: userId } });
  await deleteStoredFile(target.avatarFileId);

  revalidatePath("/admin/participantes");
  revalidatePath("/admin/processo-seletivo");
  revalidatePath("/admin/equipes");

  return success(`${target.fullName} foi removido da plataforma.`);
}

// ------------------------------------------------------------------ avaliação

export async function saveEvaluationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requirePermission("evaluations.manage");

  const parsed = parseForm(evaluationSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { userId, context, note, criterionIds, criterionScores } = parsed.data;
  const scores = zipScores(criterionIds, criterionScores);

  const result = await saveEvaluation({
    userId,
    evaluatorId: admin.id,
    context,
    note: note ?? null,
    scores,
  });

  if (!result.ok) return failure(result.error);

  revalidatePath(`/admin/participantes/${userId}`);
  revalidatePath("/admin/avaliacoes");

  return success("Avaliação registrada.");
}

export async function addNoteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requirePermission("participants.manage");

  const parsed = parseForm(participantNoteSchema, formData);
  if (!parsed.ok) return parsed.state;

  await addParticipantNote(parsed.data.userId, admin.id, parsed.data.body);

  revalidatePath(`/admin/participantes/${parsed.data.userId}`);

  return success("Observação registrada.");
}

// --------------------------------------------------------------------- turmas

export async function saveCohortAction(
  cohortId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("cohorts.manage");

  const parsed = parseForm(cohortSchema, formData);
  if (!parsed.ok) return parsed.state;

  const data = parsed.data;

  const duplicate = await db.cohort.findFirst({
    where: { code: data.code, ...(cohortId ? { id: { not: cohortId } } : {}) },
    select: { id: true },
  });

  if (duplicate) return failure("Já existe uma turma com esse código.");

  if (cohortId) {
    await db.cohort.update({ where: { id: cohortId }, data });
  } else {
    await db.cohort.create({ data });
  }

  revalidatePath("/admin/turmas");

  return success(cohortId ? "Turma atualizada." : "Turma criada.");
}

export async function deleteCohortAction(cohortId: string): Promise<FormState> {
  await requirePermission("cohorts.manage");

  const members = await db.user.count({ where: { cohortId } });
  if (members > 0) {
    return failure(
      `Esta turma possui ${members} participante(s). Mova-os antes de excluir.`,
    );
  }

  await db.cohort.delete({ where: { id: cohortId } });
  revalidatePath("/admin/turmas");

  return success("Turma excluída.");
}

export async function moveParticipantToCohortAction(
  userId: string,
  cohortId: string | null,
): Promise<FormState> {
  const admin = await requirePermission("participants.manage");

  await db.user.update({ where: { id: userId }, data: { cohortId } });

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.COHORT_CHANGED,
    message: cohortId ? "Movido para outra turma" : "Removido da turma",
    metadata: { cohortId, actorId: admin.id },
  });

  revalidatePath("/admin/turmas");
  revalidatePath("/admin/participantes");

  return success("Turma atualizada.");
}
