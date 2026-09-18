import { ArrowLeft, Clock, MapPin, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CheckInScreen } from "@/components/admin/check-in-screen";
import { AttendancePicker, MeetingStatusButton } from "@/components/admin/meeting-forms";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard } from "@/components/ui/data";
import { Alert } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_TONES,
  MEETING_STATUS_LABELS,
  MEETING_STATUS_TONES,
  type AttendanceStatus,
  type MeetingStatus,
} from "@/lib/domain/enums";
import { formatDateTime, percent } from "@/lib/utils";
import { buildCheckInQr, getMeetingDetail } from "@/server/services/meeting.service";

export async function generateMetadata({
  params,
}: PageProps<"/admin/encontros/[id]">): Promise<Metadata> {
  const { id } = await params;
  const meeting = await db.meeting.findUnique({ where: { id }, select: { title: true } });

  return { title: meeting?.title ?? "Encontro" };
}

const TIME = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

export default async function AdminMeetingPage({ params }: PageProps<"/admin/encontros/[id]">) {
  await requirePermission("cohorts.manage");

  const { id } = await params;
  const detail = await getMeetingDetail(id);

  if (!detail) notFound();

  const { meeting, roster } = detail;
  const status = meeting.status as MeetingStatus;

  // O QR só é gerado quando o check-in está aberto.
  const qr = status === "OPEN" ? await buildCheckInQr(meeting.id) : null;

  const registered = roster.filter((entry) => entry.attendance).length;
  const late = roster.filter((entry) => entry.attendance?.status === "LATE").length;

  return (
    <div className="space-y-8">
      <Link
        href="/admin/encontros"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Encontros
      </Link>

      <Card accent notched>
        <CardBody>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={MEETING_STATUS_TONES[status]} size="md">
                  {MEETING_STATUS_LABELS[status]}
                </Badge>
                {meeting.cohort && <Badge tone="neutral">{meeting.cohort.name}</Badge>}
                {meeting.module && (
                  <Badge tone="neutral">
                    {meeting.module.code} · {meeting.module.title}
                  </Badge>
                )}
              </div>

              <h1 className="mt-2 font-display text-2xl font-semibold">{meeting.title}</h1>

              {meeting.description && (
                <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">{meeting.description}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {formatDateTime(meeting.startsAt)} — {TIME.format(meeting.endsAt)}
                </span>
                {meeting.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {meeting.location}
                  </span>
                )}
                <span>Atraso após {meeting.lateAfterMinutes} min</span>
              </div>
            </div>

            <MeetingStatusButton meetingId={meeting.id} status={meeting.status} />
          </div>
        </CardBody>
      </Card>

      {/* ------------------------------------------------------------- QR + números */}
      <section className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <SectionHeader label="Sala" title="Código de presença" className="mb-3" />
          <CheckInScreen meetingId={meeting.id} initial={qr} />

          {status !== "OPEN" && (
            <Alert tone="info" className="mt-3">
              Abra o check-in quando a turma estiver na sala. O código só existe enquanto
              estiver aberto.
            </Alert>
          )}
        </div>

        <div>
          <SectionHeader
            label={`${registered} de ${roster.length}`}
            title="Presença ao vivo"
            className="mb-3"
          />

          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Confirmados"
              value={registered}
              icon={<Users className="h-4 w-4" />}
              tone="success"
            />
            <StatCard label="Atrasos" value={late} tone={late > 0 ? "warning" : "default"} />
          </div>

          <Card className="mt-3">
            <CardBody>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="label-tech">Comparecimento</span>
                <span className="font-mono text-sm text-gold-400">
                  {percent(registered, roster.length)}%
                </span>
              </div>
              <ProgressBar value={percent(registered, roster.length)} segmented />
            </CardBody>
          </Card>
        </div>
      </section>

      {/* --------------------------------------------------------------- lista */}
      <section>
        <SectionHeader
          label="Lançamento manual disponível"
          title="Lista de presença"
          description="Quem esqueceu o celular ou tem falta justificada pode ser marcado aqui."
          className="mb-3"
        />

        <div className="space-y-2">
          {roster.map(({ participant, attendance }) => (
            <Card key={participant.id} accent={Boolean(attendance)}>
              <CardBody className="flex flex-wrap items-center gap-3 py-3">
                <Link href={`/admin/participantes/${participant.id}`} className="shrink-0">
                  <Avatar name={participant.fullName} src={participant.avatarUrl} size="sm" />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/participantes/${participant.id}`}
                    className="block truncate text-sm font-medium text-ink hover:text-gold-400"
                  >
                    {participant.fullName}
                  </Link>
                  <p className="truncate text-xs text-ink-dim">
                    {attendance
                      ? `${attendance.method === "QR" ? "QR" : "Manual"} · ${TIME.format(attendance.checkedInAt)}${
                          attendance.registeredBy ? ` · por ${attendance.registeredBy.fullName}` : ""
                        }`
                      : (participant.course ?? "Sem registro")}
                  </p>
                </div>

                {attendance && (
                  <Badge tone={ATTENDANCE_STATUS_TONES[attendance.status as AttendanceStatus]}>
                    {ATTENDANCE_STATUS_LABELS[attendance.status as AttendanceStatus]}
                  </Badge>
                )}

                <AttendancePicker
                  meetingId={meeting.id}
                  userId={participant.id}
                  current={(attendance?.status as AttendanceStatus) ?? null}
                />
              </CardBody>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
