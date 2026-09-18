import "server-only";

import QRCode from "qrcode";

import {
  currentCheckInToken,
  isValidCheckInToken,
  secondsUntilRotation,
} from "@/lib/auth/checkin-token";
import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import type { AttendanceStatus } from "@/lib/domain/enums";

import { logActivity } from "./activity.service";
import { notify } from "./notification.service";
import type { ActionResult } from "./types";
import { actionError, actionOk } from "./types";
import { grantXp } from "./xp.service";

/**
 * Encontros presenciais e presença.
 *
 * O check-in só funciona com o encontro em `OPEN` e com um token válido da
 * janela atual — ver `lib/auth/checkin-token.ts` para o porquê da rotação.
 */

export type CheckInPayload = {
  qrDataUrl: string;
  checkInUrl: string;
  expiresInSeconds: number;
};

/** Gera o QR exibido na sala. Chamado a cada rotação do token. */
export async function buildCheckInQr(meetingId: string): Promise<CheckInPayload | null> {
  const meeting = await db.meeting.findUnique({
    where: { id: meetingId },
    select: { id: true, checkInSecret: true, status: true },
  });

  if (!meeting || meeting.status !== "OPEN") return null;

  const token = currentCheckInToken(meeting.checkInSecret, meeting.id);
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const checkInUrl = `${base}/presenca/${meeting.id}?t=${token}`;

  const qrDataUrl = await QRCode.toDataURL(checkInUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 512,
    color: { dark: "#0a0a0c", light: "#ffffff" },
  });

  return { qrDataUrl, checkInUrl, expiresInSeconds: secondsUntilRotation() };
}

export type CheckInResult = {
  meetingTitle: string;
  status: AttendanceStatus;
  alreadyRegistered: boolean;
  xpAwarded: number;
};

/** Registra a presença a partir da leitura do QR. */
export async function checkIn(
  userId: string,
  meetingId: string,
  token: string,
): Promise<ActionResult<CheckInResult>> {
  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });

  if (!meeting) return actionError("Encontro não encontrado.");

  if (meeting.status === "CANCELLED") {
    return actionError("Este encontro foi cancelado.");
  }

  if (meeting.status !== "OPEN") {
    return actionError(
      "O check-in deste encontro não está aberto. Peça para a organização liberar na sala.",
    );
  }

  if (!isValidCheckInToken(token, meeting.checkInSecret, meeting.id)) {
    return actionError(
      "Este código expirou. Aponte a câmera novamente para o QR na tela da sala.",
    );
  }

  // O encontro pode ser restrito a uma turma.
  if (meeting.cohortId) {
    const user = await db.user.findUnique({ where: { id: userId }, select: { cohortId: true } });

    if (user?.cohortId !== meeting.cohortId) {
      return actionError("Este encontro é de outra turma.");
    }
  }

  const existing = await db.attendance.findUnique({
    where: { meetingId_userId: { meetingId, userId } },
  });

  if (existing) {
    return actionOk({
      meetingTitle: meeting.title,
      status: existing.status as AttendanceStatus,
      alreadyRegistered: true,
      xpAwarded: 0,
    });
  }

  const now = new Date();
  const lateThreshold = new Date(meeting.startsAt.getTime() + meeting.lateAfterMinutes * 60_000);
  const status: AttendanceStatus = now > lateThreshold ? "LATE" : "PRESENT";

  await db.attendance.create({
    data: { meetingId, userId, status, method: "QR", checkedInAt: now },
  });

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.MEETING_ATTENDED,
    message: `Presença confirmada em "${meeting.title}"${status === "LATE" ? " (com atraso)" : ""}`,
    metadata: { meetingId, status },
  });

  let xpAwarded = 0;

  if (meeting.xpReward > 0) {
    await grantXp({
      userId,
      amount: meeting.xpReward,
      reason: "MEETING",
      description: `Presença: ${meeting.title}`,
      refType: "meeting",
      refId: meeting.id,
    });
    xpAwarded = meeting.xpReward;
  }

  return actionOk({
    meetingTitle: meeting.title,
    status,
    alreadyRegistered: false,
    xpAwarded,
  });
}

/** Lançamento manual pela organização (quem esqueceu o celular, justificativas). */
export async function setAttendance(
  meetingId: string,
  userId: string,
  status: AttendanceStatus,
  registeredById: string,
  note?: string | null,
): Promise<ActionResult<void>> {
  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return actionError("Encontro não encontrado.");

  const existing = await db.attendance.findUnique({
    where: { meetingId_userId: { meetingId, userId } },
  });

  // "Ausente" registrado manualmente equivale a limpar a presença.
  if (status === "ABSENT") {
    if (existing) await db.attendance.delete({ where: { id: existing.id } });
    return actionOk();
  }

  await db.attendance.upsert({
    where: { meetingId_userId: { meetingId, userId } },
    create: {
      meetingId,
      userId,
      status,
      method: "MANUAL",
      registeredById,
      note: note ?? null,
    },
    update: { status, method: "MANUAL", registeredById, note: note ?? null },
  });

  if (!existing) {
    await logActivity({
      userId,
      type: ACTIVITY_TYPES.MEETING_ATTENDED,
      message: `Presença registrada pela organização em "${meeting.title}"`,
      metadata: { meetingId, status, manual: true },
    });
  }

  return actionOk();
}

/** Abre ou fecha o check-in do encontro. */
export async function setMeetingStatus(
  meetingId: string,
  status: string,
): Promise<ActionResult<void>> {
  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return actionError("Encontro não encontrado.");

  await db.meeting.update({ where: { id: meetingId }, data: { status } });

  // Avisa quem deve comparecer no momento em que o check-in abre.
  if (status === "OPEN" && meeting.status !== "OPEN") {
    const participants = await db.user.findMany({
      where: {
        role: "PARTICIPANT",
        active: true,
        ...(meeting.cohortId ? { cohortId: meeting.cohortId } : {}),
      },
      select: { id: true },
    });

    const { notifyMany } = await import("./notification.service");

    await notifyMany(
      participants.map((participant) => participant.id),
      {
        title: "Check-in liberado",
        body: `${meeting.title} — leia o QR na sala para marcar presença.`,
        kind: "INFO",
        link: "/encontros",
      },
    );
  }

  return actionOk();
}

/**
 * Agenda visível ao participante, já com a própria presença resolvida e
 * separada em passado/futuro.
 *
 * A partição sai daqui e não da página porque ler o relógio é efeito colateral:
 * componentes de renderização devem receber os dados prontos.
 */
export async function getMeetingsForUser(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { cohortId: true } });

  const meetings = await db.meeting.findMany({
    where: {
      status: { not: "CANCELLED" },
      OR: [{ cohortId: null }, ...(user?.cohortId ? [{ cohortId: user.cohortId }] : [])],
    },
    orderBy: { startsAt: "asc" },
    include: {
      cohort: { select: { name: true } },
      module: { select: { code: true, title: true, slug: true } },
      attendances: { where: { userId } },
      _count: { select: { attendances: true } },
    },
  });

  const withAttendance = meetings.map((meeting) => ({
    ...meeting,
    myAttendance: meeting.attendances[0] ?? null,
  }));

  const now = Date.now();

  return {
    upcoming: withAttendance.filter((meeting) => meeting.endsAt.getTime() >= now),
    past: withAttendance
      .filter((meeting) => meeting.endsAt.getTime() < now)
      .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime()),
  };
}

/** Encontros da organização, separados por momento e situação. */
export async function getMeetingsForAdmin() {
  const meetings = await db.meeting.findMany({
    orderBy: { startsAt: "desc" },
    include: {
      cohort: { select: { id: true, name: true } },
      module: { select: { code: true, title: true } },
      _count: { select: { attendances: true } },
    },
  });

  const now = Date.now();

  return {
    all: meetings,
    upcoming: meetings
      .filter((meeting) => meeting.startsAt.getTime() >= now && meeting.status !== "OPEN")
      .reverse(),
    past: meetings.filter((meeting) => meeting.startsAt.getTime() < now),
    openNow: meetings.filter((meeting) => meeting.status === "OPEN"),
  };
}

export type AttendanceSummary = {
  total: number;
  present: number;
  late: number;
  missed: number;
  rate: number;
};

/** Frequência do participante nos encontros que já aconteceram. */
export async function getAttendanceSummary(userId: string): Promise<AttendanceSummary> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { cohortId: true } });

  const past = await db.meeting.findMany({
    where: {
      status: { in: ["OPEN", "CLOSED"] },
      startsAt: { lte: new Date() },
      OR: [{ cohortId: null }, ...(user?.cohortId ? [{ cohortId: user.cohortId }] : [])],
    },
    select: { id: true },
  });

  if (past.length === 0) {
    return { total: 0, present: 0, late: 0, missed: 0, rate: 0 };
  }

  const records = await db.attendance.findMany({
    where: { userId, meetingId: { in: past.map((meeting) => meeting.id) } },
    select: { status: true },
  });

  const present = records.filter((entry) => entry.status === "PRESENT").length;
  const late = records.filter((entry) => entry.status === "LATE").length;
  const justified = records.filter((entry) => entry.status === "JUSTIFIED").length;
  const attended = present + late + justified;

  return {
    total: past.length,
    present,
    late,
    missed: past.length - attended,
    rate: Math.round((attended / past.length) * 100),
  };
}

/** Frequência de todos os participantes — usada na filtragem do painel. */
export async function getAttendanceRates(): Promise<Map<string, number>> {
  const past = await db.meeting.findMany({
    where: { status: { in: ["OPEN", "CLOSED"] }, startsAt: { lte: new Date() } },
    select: { id: true, cohortId: true },
  });

  if (past.length === 0) return new Map();

  const [participants, records] = await Promise.all([
    db.user.findMany({ where: { role: "PARTICIPANT" }, select: { id: true, cohortId: true } }),
    db.attendance.findMany({
      where: { meetingId: { in: past.map((meeting) => meeting.id) } },
      select: { userId: true, meetingId: true, status: true },
    }),
  ]);

  const attendedByUser = new Map<string, Set<string>>();

  for (const record of records) {
    if (record.status === "ABSENT") continue;
    const set = attendedByUser.get(record.userId) ?? new Set<string>();
    set.add(record.meetingId);
    attendedByUser.set(record.userId, set);
  }

  const rates = new Map<string, number>();

  for (const participant of participants) {
    // Cada pessoa é medida apenas contra os encontros que lhe cabiam.
    const expected = past.filter(
      (meeting) => !meeting.cohortId || meeting.cohortId === participant.cohortId,
    );

    if (expected.length === 0) {
      rates.set(participant.id, 0);
      continue;
    }

    const attended = attendedByUser.get(participant.id) ?? new Set();
    const hits = expected.filter((meeting) => attended.has(meeting.id)).length;

    rates.set(participant.id, Math.round((hits / expected.length) * 100));
  }

  return rates;
}

/** Detalhe do encontro para a tela da organização. */
export async function getMeetingDetail(meetingId: string) {
  const meeting = await db.meeting.findUnique({
    where: { id: meetingId },
    include: {
      cohort: { select: { id: true, name: true } },
      module: { select: { code: true, title: true } },
      attendances: {
        orderBy: { checkedInAt: "asc" },
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true, course: true } },
          registeredBy: { select: { fullName: true } },
        },
      },
    },
  });

  if (!meeting) return null;

  // Quem era esperado neste encontro, para listar também os ausentes.
  const expected = await db.user.findMany({
    where: {
      role: "PARTICIPANT",
      active: true,
      ...(meeting.cohortId ? { cohortId: meeting.cohortId } : {}),
    },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, avatarUrl: true, course: true },
  });

  const byUser = new Map(meeting.attendances.map((entry) => [entry.userId, entry]));

  return {
    meeting,
    roster: expected.map((participant) => ({
      participant,
      attendance: byUser.get(participant.id) ?? null,
    })),
  };
}

export async function notifyMeetingCreated(meetingId: string): Promise<void> {
  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return;

  const participants = await db.user.findMany({
    where: {
      role: "PARTICIPANT",
      active: true,
      ...(meeting.cohortId ? { cohortId: meeting.cohortId } : {}),
    },
    select: { id: true },
  });

  for (const participant of participants) {
    await notify({
      userId: participant.id,
      title: "Novo encontro presencial",
      body: meeting.title,
      kind: "INFO",
      link: "/encontros",
    });
  }
}
