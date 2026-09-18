"use server";

import { revalidatePath } from "next/cache";

import { generateCheckInSecret } from "@/lib/auth/checkin-token";
import { requirePermission, requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import type { AttendanceStatus } from "@/lib/domain/enums";
import { attendanceSchema, meetingSchema } from "@/lib/validation/platform";
import {
  buildCheckInQr,
  checkIn,
  notifyMeetingCreated,
  setAttendance,
  setMeetingStatus,
  type CheckInPayload,
} from "@/server/services/meeting.service";

import { failure, parseForm, success, type FormState } from "./utils";

// ------------------------------------------------------------- participante

export async function checkInAction(
  meetingId: string,
  token: string,
): Promise<FormState> {
  const user = await requireUser(`/presenca/${meetingId}?t=${token}`);

  const result = await checkIn(user.id, meetingId, token);

  if (!result.ok) return failure(result.error);

  revalidatePath("/encontros");
  revalidatePath("/dashboard");

  const { alreadyRegistered, status, meetingTitle, xpAwarded } = result.data;

  if (alreadyRegistered) {
    return success(`Sua presença em "${meetingTitle}" já estava registrada.`);
  }

  return success(
    status === "LATE"
      ? `Presença registrada com atraso em "${meetingTitle}".`
      : `Presença confirmada em "${meetingTitle}"!${xpAwarded > 0 ? ` +${xpAwarded} XP` : ""}`,
  );
}

// -------------------------------------------------------------- organização

/** Chamada periodicamente pela tela da sala para rotacionar o QR. */
export async function refreshCheckInQrAction(
  meetingId: string,
): Promise<CheckInPayload | null> {
  await requirePermission("cohorts.manage");

  return buildCheckInQr(meetingId);
}

export async function saveMeetingAction(
  meetingId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("cohorts.manage");

  const parsed = parseForm(meetingSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { durationMinutes, endsAt, cohortId, moduleId, status, ...data } = parsed.data;

  // O término pode vir explícito ou ser calculado pela duração informada.
  const finish = endsAt ?? new Date(data.startsAt.getTime() + durationMinutes * 60_000);

  const payload = {
    ...data,
    endsAt: finish,
    cohortId: cohortId || null,
    moduleId: moduleId || null,
    ...(status ? { status } : {}),
  };

  if (meetingId) {
    await db.meeting.update({ where: { id: meetingId }, data: payload });
  } else {
    const created = await db.meeting.create({
      data: { ...payload, checkInSecret: generateCheckInSecret() },
    });

    await notifyMeetingCreated(created.id);
  }

  revalidatePath("/admin/encontros");
  revalidatePath("/encontros");

  return success(meetingId ? "Encontro atualizado." : "Encontro criado.");
}

export async function setMeetingStatusAction(
  meetingId: string,
  status: string,
): Promise<FormState> {
  await requirePermission("cohorts.manage");

  if (!["SCHEDULED", "OPEN", "CLOSED", "CANCELLED"].includes(status)) {
    return failure("Status inválido.");
  }

  const result = await setMeetingStatus(meetingId, status);
  if (!result.ok) return failure(result.error);

  revalidatePath("/admin/encontros");
  revalidatePath(`/admin/encontros/${meetingId}`);
  revalidatePath("/encontros");

  return success(
    status === "OPEN"
      ? "Check-in aberto. Projete o QR na sala."
      : status === "CLOSED"
        ? "Check-in encerrado."
        : "Encontro atualizado.",
  );
}

export async function deleteMeetingAction(meetingId: string): Promise<FormState> {
  await requirePermission("cohorts.manage");

  await db.meeting.delete({ where: { id: meetingId } });

  revalidatePath("/admin/encontros");
  revalidatePath("/encontros");

  return success("Encontro excluído.");
}

/** Lançamento manual de presença pela organização. */
export async function setAttendanceAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requirePermission("cohorts.manage");

  const parsed = parseForm(attendanceSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { meetingId, userId, status, note } = parsed.data;

  const result = await setAttendance(
    meetingId,
    userId,
    status as AttendanceStatus,
    admin.id,
    note ?? null,
  );

  if (!result.ok) return failure(result.error);

  revalidatePath(`/admin/encontros/${meetingId}`);

  return success("Presença atualizada.");
}

export async function quickAttendanceAction(
  meetingId: string,
  userId: string,
  status: string,
): Promise<FormState> {
  const admin = await requirePermission("cohorts.manage");

  const result = await setAttendance(
    meetingId,
    userId,
    status as AttendanceStatus,
    admin.id,
    null,
  );

  if (!result.ok) return failure(result.error);

  revalidatePath(`/admin/encontros/${meetingId}`);

  return success("Presença atualizada.");
}
