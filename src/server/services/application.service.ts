import "server-only";

import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import { parseStringList, serializeStringList } from "@/lib/json";

import { logActivity } from "./activity.service";
import type { ActionResult } from "./types";
import { actionOk } from "./types";

/**
 * Inscrição no processo seletivo.
 *
 * É a origem dos dados que antes eram digitados à mão no perfil: curso,
 * período, disponibilidade, conhecimento prévio e interesse. Ao enviar, os
 * campos correspondentes do `User` são sincronizados, para o resto da
 * plataforma continuar lendo de um lugar só.
 */

export type ApplicationInput = {
  course: string;
  period: string;
  registration?: string | null;
  preferredShift: string;
  availableDays: string[];
  weeklyHours: number;
  scheduleNotes?: string | null;
  programmingLevel: number;
  electronicsLevel: number;
  roboticsLevel: number;
  knownLanguages: string[];
  knownTools: string[];
  motivation: string;
  interests: string[];
  expectations?: string | null;
  previousExperience?: string | null;
  hasCompeted: boolean;
};

export async function saveApplication(
  userId: string,
  input: ApplicationInput,
  submit: boolean,
): Promise<ActionResult<{ status: string }>> {
  const status = submit ? "SUBMITTED" : "DRAFT";

  const data = {
    course: input.course,
    period: input.period,
    registration: input.registration ?? null,
    preferredShift: input.preferredShift,
    availableDays: serializeStringList(input.availableDays),
    weeklyHours: input.weeklyHours,
    scheduleNotes: input.scheduleNotes ?? null,
    programmingLevel: input.programmingLevel,
    electronicsLevel: input.electronicsLevel,
    roboticsLevel: input.roboticsLevel,
    knownLanguages: serializeStringList(input.knownLanguages),
    knownTools: serializeStringList(input.knownTools),
    motivation: input.motivation,
    interests: serializeStringList(input.interests),
    expectations: input.expectations ?? null,
    previousExperience: input.previousExperience ?? null,
    hasCompeted: input.hasCompeted,
    status,
    submittedAt: submit ? new Date() : null,
  };

  const existing = await db.application.findUnique({ where: { userId } });

  await db.application.upsert({
    where: { userId },
    create: { userId, ...data },
    update: { ...data, submittedAt: submit ? (existing?.submittedAt ?? new Date()) : null },
  });

  // Espelha no perfil o que o resto da plataforma já consome.
  await db.user.update({
    where: { id: userId },
    data: {
      course: input.course,
      period: input.period,
      availability: input.preferredShift,
      priorExperience: input.previousExperience ?? null,
      interests: serializeStringList(input.interests),
    },
  });

  if (submit && existing?.status !== "SUBMITTED") {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.APPLICATION_SUBMITTED,
      message: "Enviou a inscrição do processo seletivo",
    });
  }

  return actionOk({ status });
}

export async function getApplication(userId: string) {
  const application = await db.application.findUnique({ where: { userId } });

  if (!application) return null;

  return {
    ...application,
    availableDaysList: parseStringList(application.availableDays),
    knownLanguagesList: parseStringList(application.knownLanguages),
    knownToolsList: parseStringList(application.knownTools),
    interestsList: parseStringList(application.interests),
  };
}

/** Média das três autoavaliações — usada na ordenação e nos filtros. */
export function overallSkill(application: {
  programmingLevel: number;
  electronicsLevel: number;
  roboticsLevel: number;
}): number {
  return (
    (application.programmingLevel + application.electronicsLevel + application.roboticsLevel) / 3
  );
}

/** Inscrições de todos os participantes, para a filtragem do painel. */
export async function getApplicationsByUser() {
  const applications = await db.application.findMany();

  return new Map(applications.map((application) => [application.userId, application]));
}
