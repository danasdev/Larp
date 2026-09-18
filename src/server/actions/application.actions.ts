"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import { applicationSchema } from "@/lib/validation/platform";
import { saveApplication } from "@/server/services/application.service";

import { failure, parseForm, success, type FormState } from "./utils";

export async function saveApplicationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser("/inscricao");

  const parsed = parseForm(applicationSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { submit, ...input } = parsed.data;

  const result = await saveApplication(user.id, input, submit);

  if (!result.ok) return failure(result.error);

  revalidatePath("/inscricao");
  revalidatePath("/perfil");
  revalidatePath("/dashboard");

  return success(
    submit
      ? "Inscrição enviada. A organização vai analisar e retornar em breve."
      : "Rascunho salvo. Você pode continuar depois.",
  );
}
