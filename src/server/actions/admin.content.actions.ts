"use server";

import { revalidatePath } from "next/cache";

import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { serializeStringList } from "@/lib/json";
import { slugify } from "@/lib/utils";
import { lessonSchema, materialSchema, moduleSchema, questionSchema } from "@/lib/validation/platform";
import {
  deleteStoredFile,
  readOptionalFile,
  storeUpload,
} from "@/server/services/file.service";
import { notifyMany } from "@/server/services/notification.service";

import { failure, parseForm, success, type FormState } from "./utils";

/** Garante unicidade do slug acrescentando um sufixo numérico. */
async function uniqueSlug(
  base: string,
  check: (slug: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base) || "item";
  let candidate = root;
  let counter = 2;

  while (await check(candidate)) {
    candidate = `${root}-${counter}`;
    counter += 1;
  }

  return candidate;
}

// -------------------------------------------------------------------- módulos

export async function saveModuleAction(
  moduleId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("content.manage");

  const parsed = parseForm(moduleSchema, formData);
  if (!parsed.ok) return parsed.state;

  const data = parsed.data;

  const duplicateCode = await db.module.findFirst({
    where: { code: data.code, ...(moduleId ? { id: { not: moduleId } } : {}) },
    select: { id: true },
  });

  if (duplicateCode) return failure("Já existe um módulo com esse código.");

  if (moduleId) {
    await db.module.update({ where: { id: moduleId }, data });
  } else {
    const slug = await uniqueSlug(data.title, async (candidate) =>
      Boolean(await db.module.findUnique({ where: { slug: candidate }, select: { id: true } })),
    );

    await db.module.create({ data: { ...data, slug } });
  }

  revalidatePath("/admin/modulos");
  revalidatePath("/trilha");

  return success(moduleId ? "Módulo atualizado." : "Módulo criado.");
}

export async function deleteModuleAction(moduleId: string): Promise<FormState> {
  await requirePermission("content.manage");

  await db.module.delete({ where: { id: moduleId } });

  revalidatePath("/admin/modulos");
  revalidatePath("/trilha");

  return success("Módulo excluído.");
}

export async function toggleModulePublishedAction(
  moduleId: string,
  published: boolean,
): Promise<FormState> {
  await requirePermission("content.manage");

  await db.module.update({ where: { id: moduleId }, data: { published } });

  revalidatePath("/admin/modulos");
  revalidatePath("/trilha");

  return success(published ? "Módulo publicado." : "Módulo despublicado.");
}

// -------------------------------------------------------------------- aulas

export async function saveLessonAction(
  lessonId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("content.manage");

  const parsed = parseForm(lessonSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { moduleId, ...data } = parsed.data;

  if (lessonId) {
    await db.lesson.update({ where: { id: lessonId }, data: { ...data, moduleId } });
  } else {
    const slug = await uniqueSlug(data.title, async (candidate) =>
      Boolean(
        await db.lesson.findUnique({
          where: { moduleId_slug: { moduleId, slug: candidate } },
          select: { id: true },
        }),
      ),
    );

    await db.lesson.create({ data: { ...data, moduleId, slug } });

    if (data.published) {
      const participants = await db.user.findMany({
        where: { role: "PARTICIPANT", active: true },
        select: { id: true },
      });

      await notifyMany(
        participants.map((participant) => participant.id),
        {
          title: "Novo material disponível",
          body: data.title,
          kind: "MATERIAL",
          link: "/trilha",
        },
      );
    }
  }

  revalidatePath("/admin/conteudos");
  revalidatePath("/trilha");

  return success(lessonId ? "Conteúdo atualizado." : "Conteúdo criado.");
}

export async function deleteLessonAction(lessonId: string): Promise<FormState> {
  await requirePermission("content.manage");

  await db.lesson.delete({ where: { id: lessonId } });

  revalidatePath("/admin/conteudos");
  revalidatePath("/trilha");

  return success("Conteúdo excluído.");
}

// ----------------------------------------------------------------- materiais

export async function saveMaterialAction(
  materialId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requirePermission("content.manage");

  const parsed = parseForm(materialSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { moduleId, lessonId, ...data } = parsed.data;

  const upload = readOptionalFile(formData, "materialFile");
  const isInline = ["TEXT", "CODE"].includes(data.type);

  const existing = materialId
    ? await db.material.findUnique({ where: { id: materialId }, select: { fileId: true } })
    : null;

  // Um material precisa de alguma origem: texto/código digitado, endereço
  // externo ou arquivo enviado (o que já existia também conta na edição).
  if (isInline && !data.content) {
    return failure("Escreva o conteúdo do material.", {
      content: ["Escreva o conteúdo do material."],
    });
  }

  if (!isInline && !data.url && !upload && !existing?.fileId) {
    return failure("Envie um arquivo ou informe o endereço do material.", {
      url: ["Envie um arquivo ou informe o endereço do material."],
    });
  }

  let fileId = existing?.fileId ?? null;
  let url = data.url ?? null;

  if (upload) {
    const stored = await storeUpload({
      file: upload,
      scope: "MATERIAL",
      uploadedById: admin.id,
    });

    if (!stored.ok) return failure(stored.error, { materialFile: [stored.error] });

    fileId = stored.data.id;
    url = stored.data.url;
  } else if (fileId && !data.url) {
    // Mantém o arquivo já anexado quando a edição não mexeu nele.
    url = `/api/arquivos/${fileId}`;
  } else if (data.url) {
    // Passou a apontar para um endereço externo: o arquivo antigo sai.
    fileId = null;
  }

  const payload = {
    ...data,
    url: isInline ? null : url,
    fileId: isInline ? null : fileId,
    moduleId: moduleId || null,
    lessonId: lessonId || null,
  };

  if (materialId) {
    await db.material.update({ where: { id: materialId }, data: payload });
  } else {
    await db.material.create({ data: payload });
  }

  if (existing?.fileId && existing.fileId !== payload.fileId) {
    await deleteStoredFile(existing.fileId);
  }

  revalidatePath("/admin/conteudos");
  revalidatePath("/trilha");

  return success(materialId ? "Material atualizado." : "Material adicionado.");
}

export async function deleteMaterialAction(materialId: string): Promise<FormState> {
  await requirePermission("content.manage");

  const material = await db.material.findUnique({
    where: { id: materialId },
    select: { fileId: true },
  });

  await db.material.delete({ where: { id: materialId } });
  await deleteStoredFile(material?.fileId);

  revalidatePath("/admin/conteudos");
  revalidatePath("/trilha");

  return success("Material removido.");
}

// ------------------------------------------------------------------ questões

export async function saveQuestionAction(
  questionId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("content.manage");

  const parsed = parseForm(questionSchema, formData);
  if (!parsed.ok) return parsed.state;

  const {
    moduleId,
    lessonId,
    options,
    correctOption,
    correctBoolean,
    acceptedAnswers,
    type,
    ...data
  } = parsed.data;

  const payload = {
    ...data,
    type,
    moduleId,
    lessonId: lessonId || null,
    correctBoolean: type === "TRUE_FALSE" ? correctBoolean === "true" : null,
    acceptedAnswers:
      type === "SHORT_ANSWER"
        ? serializeStringList(
            (acceptedAnswers ?? "")
              .split(/[\n;]/)
              .map((answer) => answer.trim())
              .filter(Boolean),
          )
        : null,
  };

  const filledOptions = options.filter(Boolean);

  await db.$transaction(async (tx) => {
    const record = questionId
      ? await tx.question.update({ where: { id: questionId }, data: payload })
      : await tx.question.create({ data: payload });

    // Alternativas são sempre reescritas — mantém a ordem e a marcação correta.
    await tx.questionOption.deleteMany({ where: { questionId: record.id } });

    if (type === "MULTIPLE_CHOICE") {
      await tx.questionOption.createMany({
        data: filledOptions.map((text, index) => ({
          questionId: record.id,
          text,
          isCorrect: index === correctOption,
          order: index,
        })),
      });
    }
  });

  revalidatePath("/admin/questoes");
  revalidatePath("/trilha");

  return success(questionId ? "Questão atualizada." : "Questão criada.");
}

export async function deleteQuestionAction(questionId: string): Promise<FormState> {
  await requirePermission("content.manage");

  await db.question.delete({ where: { id: questionId } });

  revalidatePath("/admin/questoes");
  revalidatePath("/trilha");

  return success("Questão excluída.");
}
