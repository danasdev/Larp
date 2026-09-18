"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import type { AttachmentType } from "@/lib/domain/enums";
import { answerSchema, joinTeamSchema, submissionSchema, teamPostSchema } from "@/lib/validation/platform";
import { saveSubmission, type AttachmentInput } from "@/server/services/challenge.service";
import { readFileList } from "@/server/services/file.service";
import { markAllAsRead, markAsRead } from "@/server/services/notification.service";
import { setLessonCompletion, touchLesson } from "@/server/services/progress.service";
import { answerQuestion } from "@/server/services/question.service";
import { joinTeamByPin } from "@/server/services/team.service";

import { failure, parseForm, success, type FormState } from "./utils";

// ---------------------------------------------------------------- equipes

export async function joinTeamAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();

  const parsed = parseForm(joinTeamSchema, formData);
  if (!parsed.ok) return parsed.state;

  const result = await joinTeamByPin(user.id, parsed.data.pin);

  if (!result.ok) return failure(result.error);

  revalidatePath("/equipe");
  revalidatePath("/dashboard");

  return success(result.message ?? `Você entrou na equipe ${result.data.teamName}.`);
}

export async function createTeamPostAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const membership = await db.teamMember.findUnique({ where: { userId: user.id } });
  if (!membership) return failure("Você ainda não faz parte de uma equipe.");

  const parsed = parseForm(teamPostSchema, formData);
  if (!parsed.ok) return parsed.state;

  await db.teamPost.create({
    data: { teamId: membership.teamId, authorId: user.id, body: parsed.data.body },
  });

  revalidatePath("/equipe");

  return success("Mensagem publicada no mural.");
}

// ---------------------------------------------------------------- trilha

export async function markLessonAction(
  lessonId: string,
  completed: boolean,
): Promise<FormState> {
  const user = await requireUser();

  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, published: true, module: { select: { slug: true, published: true } } },
  });

  if (!lesson || !lesson.published || !lesson.module.published) {
    return failure("Conteúdo não disponível.");
  }

  const { xpAwarded } = await setLessonCompletion(user.id, lessonId, completed);

  revalidatePath(`/trilha/${lesson.module.slug}`);
  revalidatePath("/trilha");
  revalidatePath("/dashboard");

  return success(
    completed
      ? xpAwarded > 0
        ? `Conteúdo concluído. +${xpAwarded} XP`
        : "Conteúdo concluído."
      : "Marcado como não concluído.",
  );
}

/** Registra o último acesso a um conteúdo (chamado ao abrir a leitura). */
export async function touchLessonAction(lessonId: string): Promise<void> {
  const user = await requireUser();
  await touchLesson(user.id, lessonId);
}

export async function answerQuestionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const parsed = parseForm(answerSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { questionId, optionId, answerBoolean, answerText } = parsed.data;

  const result = await answerQuestion(user.id, questionId, {
    optionId: optionId ?? null,
    answerBoolean:
      answerBoolean === undefined ? null : answerBoolean === "true",
    answerText: answerText ?? null,
  });

  if (!result.ok) return failure(result.error);

  revalidatePath("/trilha");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: result.data.isCorrect ? "Correto!" : "Não foi dessa vez.",
    data: result.data,
  };
}

// --------------------------------------------------------------- desafios

/** Monta os anexos a partir das listas paralelas do formulário. */
function buildAttachments(
  types: string[],
  titles: string[],
  values: string[],
): AttachmentInput[] {
  return types
    .map((type, index) => ({
      type: type as AttachmentType,
      title: titles[index]?.trim() || null,
      value: values[index]?.trim() ?? "",
    }))
    .filter((entry) => entry.value.length > 0)
    .map((entry) => {
      const isInline = entry.type === "CODE" || entry.type === "TEXT";

      return {
        type: entry.type,
        title: entry.title,
        url: isInline ? null : entry.value,
        content: isInline ? entry.value : null,
        language: entry.type === "CODE" ? "cpp" : null,
      };
    });
}

export async function saveSubmissionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const parsed = parseForm(submissionSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { challengeId, description, submit, attachmentTypes, attachmentTitles, attachmentValues } =
    parsed.data;

  const result = await saveSubmission({
    userId: user.id,
    challengeId,
    description,
    attachments: buildAttachments(attachmentTypes, attachmentTitles, attachmentValues),
    files: readFileList(formData, "attachmentFiles"),
    keepFileIds: formData.getAll("keepFileIds").map(String),
    submit,
  });

  if (!result.ok) return failure(result.error);

  revalidatePath("/desafios");
  revalidatePath("/dashboard");
  revalidatePath("/equipe");

  return success(
    submit ? "Entrega enviada para avaliação." : "Rascunho salvo. Você pode continuar depois.",
  );
}

// ----------------------------------------------------------- notificações

export async function markNotificationReadAction(notificationId: string): Promise<void> {
  const user = await requireUser();
  await markAsRead(user.id, notificationId);
  revalidatePath("/notificacoes");
}

export async function markAllNotificationsReadAction(): Promise<FormState> {
  const user = await requireUser();
  await markAllAsRead(user.id);
  revalidatePath("/notificacoes");

  return success("Notificações marcadas como lidas.");
}
