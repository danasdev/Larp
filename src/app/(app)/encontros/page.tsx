import { CalendarDays, Clock, MapPin, QrCode } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/data";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_TONES,
  MEETING_STATUS_LABELS,
  MEETING_STATUS_TONES,
  type AttendanceStatus,
  type MeetingStatus,
} from "@/lib/domain/enums";
import { cn, formatDateTime, formatRelative } from "@/lib/utils";
import { getAttendanceSummary, getMeetingsForUser } from "@/server/services/meeting.service";

export const metadata: Metadata = { title: "Encontros" };

const DAY_FORMAT = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "short",
});

const TIME_FORMAT = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

export default async function MeetingsPage() {
  const user = await requireUser("/encontros");
  const [{ upcoming, past }, summary] = await Promise.all([
    getMeetingsForUser(user.id),
    getAttendanceSummary(user.id),
  ]);

  const openNow = upcoming.filter((meeting) => meeting.status === "OPEN" && !meeting.myAttendance);

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Presencial"
        title="Encontros"
        description="A agenda do bootcamp e sua frequência. A presença é marcada lendo o QR projetado na sala."
      />

      {openNow.length > 0 && (
        <Alert tone="success" title="Check-in aberto agora">
          <p className="mb-1">
            {openNow.map((meeting) => meeting.title).join(", ")} — aponte a câmera do celular
            para o QR na tela da sala.
          </p>
        </Alert>
      )}

      {/* ------------------------------------------------------------ frequência */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Frequência"
          value={`${summary.rate}%`}
          hint={`${summary.total} encontro(s) até aqui`}
          tone="gold"
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <StatCard label="Presenças" value={summary.present} tone="success" />
        <StatCard label="Atrasos" value={summary.late} tone={summary.late > 0 ? "warning" : "default"} />
        <StatCard label="Faltas" value={summary.missed} tone={summary.missed > 0 ? "danger" : "default"} />
      </section>

      {summary.total > 0 && (
        <Card accent>
          <CardBody>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="label-tech">Sua frequência no bootcamp</span>
              <span className="font-mono text-sm text-gold-400">{summary.rate}%</span>
            </div>
            <ProgressBar value={summary.rate} segmented />
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- agenda */}
      <section>
        <SectionHeader label={`${upcoming.length} agendados`} title="Próximos encontros" className="mb-3" />

        {upcoming.length > 0 ? (
          <ol className="space-y-3">
            {upcoming.map((meeting) => {
              const status = meeting.status as MeetingStatus;
              const attendance = meeting.myAttendance;

              return (
                <li key={meeting.id}>
                  <Card accent={status === "OPEN"} interactive>
                    <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      {/* bloco de data */}
                      <div
                        className={cn(
                          "flex w-full shrink-0 items-center gap-3 sm:w-24 sm:flex-col sm:items-center sm:gap-0 sm:rounded-lg sm:border sm:border-line sm:bg-void sm:py-3",
                          status === "OPEN" && "sm:border-gold-500/40 sm:bg-gold-500/10",
                        )}
                      >
                        <span className="label-tech">{DAY_FORMAT.format(meeting.startsAt)}</span>
                        <span className="font-display text-lg font-semibold text-ink sm:mt-1">
                          {TIME_FORMAT.format(meeting.startsAt)}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={MEETING_STATUS_TONES[status]}>
                            {MEETING_STATUS_LABELS[status]}
                          </Badge>
                          {attendance && (
                            <Badge tone={ATTENDANCE_STATUS_TONES[attendance.status as AttendanceStatus]}>
                              {ATTENDANCE_STATUS_LABELS[attendance.status as AttendanceStatus]}
                            </Badge>
                          )}
                          {meeting.cohort && <Badge tone="neutral">{meeting.cohort.name}</Badge>}
                        </div>

                        <h3 className="mt-1.5 font-display font-semibold text-ink">
                          {meeting.title}
                        </h3>

                        {meeting.description && (
                          <p className="mt-1 text-sm text-ink-muted">{meeting.description}</p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-dim">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {TIME_FORMAT.format(meeting.startsAt)} — {TIME_FORMAT.format(meeting.endsAt)}
                          </span>
                          {meeting.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {meeting.location}
                            </span>
                          )}
                          {meeting.module && (
                            <span>
                              {meeting.module.code} · {meeting.module.title}
                            </span>
                          )}
                          <span>{formatRelative(meeting.startsAt)}</span>
                        </div>
                      </div>

                      {status === "OPEN" && !attendance && (
                        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-gold-500/35 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                          <QrCode className="h-4 w-4" />
                          Leia o QR na sala
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </li>
              );
            })}
          </ol>
        ) : (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="Nenhum encontro agendado"
            description="A organização publica aqui as datas dos encontros presenciais."
          />
        )}
      </section>

      {/* ------------------------------------------------------------ histórico */}
      {past.length > 0 && (
        <section>
          <SectionHeader label={`${past.length} realizados`} title="Encontros anteriores" className="mb-3" />

          <div className="space-y-2">
            {past.map((meeting) => {
              const attendance = meeting.myAttendance;

              return (
                <Card key={meeting.id}>
                  <CardBody className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{meeting.title}</p>
                      <p className="text-xs text-ink-dim">{formatDateTime(meeting.startsAt)}</p>
                    </div>

                    <Badge
                      tone={
                        attendance
                          ? ATTENDANCE_STATUS_TONES[attendance.status as AttendanceStatus]
                          : "danger"
                      }
                    >
                      {attendance
                        ? ATTENDANCE_STATUS_LABELS[attendance.status as AttendanceStatus]
                        : "Ausente"}
                    </Badge>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
