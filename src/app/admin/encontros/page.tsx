import { CalendarDays, Pencil, Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  DeleteMeetingButton,
  MeetingFormModal,
  MeetingStatusButton,
  type MeetingValues,
} from "@/components/admin/meeting-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  MEETING_STATUS_LABELS,
  MEETING_STATUS_TONES,
  type MeetingStatus,
} from "@/lib/domain/enums";
import { formatDateTime, formatRelative, percent } from "@/lib/utils";
import { getMeetingsForAdmin } from "@/server/services/meeting.service";

export const metadata: Metadata = { title: "Encontros" };

export default async function AdminMeetingsPage() {
  await requirePermission("cohorts.manage");

  const [{ all: meetings, upcoming, past, openNow }, cohorts, modules, participantCount] =
    await Promise.all([
      getMeetingsForAdmin(),
      db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      db.module.findMany({
        orderBy: { order: "asc" },
        select: { id: true, code: true, title: true },
      }),
      db.user.count({ where: { role: "PARTICIPANT", active: true } }),
    ]);

  const toValues = (meeting: (typeof meetings)[number]): MeetingValues => ({
    id: meeting.id,
    title: meeting.title,
    description: meeting.description,
    location: meeting.location,
    startsAt: meeting.startsAt,
    endsAt: meeting.endsAt,
    lateAfterMinutes: meeting.lateAfterMinutes,
    xpReward: meeting.xpReward,
    cohortId: meeting.cohortId,
    moduleId: meeting.moduleId,
  });

  const renderCard = (meeting: (typeof meetings)[number]) => {
    const status = meeting.status as MeetingStatus;
    const expected = meeting.cohortId ? null : participantCount;

    return (
      <Card key={meeting.id} accent={status === "OPEN"}>
        <CardBody>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={MEETING_STATUS_TONES[status]}>{MEETING_STATUS_LABELS[status]}</Badge>
                {meeting.cohort && <Badge tone="neutral">{meeting.cohort.name}</Badge>}
                {meeting.module && (
                  <Badge tone="neutral">
                    {meeting.module.code} · {meeting.module.title}
                  </Badge>
                )}
                {meeting.xpReward > 0 && <Badge tone="gold">+{meeting.xpReward} XP</Badge>}
              </div>

              <Link href={`/admin/encontros/${meeting.id}`} className="group">
                <h3 className="mt-2 font-display font-semibold text-ink group-hover:text-gold-300">
                  {meeting.title}
                </h3>
              </Link>

              <p className="mt-1 text-sm text-ink-muted">
                {formatDateTime(meeting.startsAt)}
                {meeting.location && ` · ${meeting.location}`}
              </p>
              <p className="text-xs text-ink-dim">{formatRelative(meeting.startsAt)}</p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <MeetingStatusButton meetingId={meeting.id} status={meeting.status} />
              <MeetingFormModal
                meeting={toValues(meeting)}
                cohorts={cohorts}
                modules={modules}
                trigger={
                  <Button variant="ghost" size="sm" title="Editar">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                }
              />
              <DeleteMeetingButton meetingId={meeting.id} />
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
                <Users className="h-3.5 w-3.5" />
                {meeting._count.attendances} presença(s)
                {expected ? ` de ${expected}` : ""}
              </span>
              <Link
                href={`/admin/encontros/${meeting.id}`}
                className="text-gold-400 hover:text-gold-300"
              >
                Abrir sala
              </Link>
            </div>
            {expected ? (
              <ProgressBar value={percent(meeting._count.attendances, expected)} size="sm" />
            ) : null}
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        label={`${meetings.length} encontros`}
        title="Encontros presenciais"
        description="Agenda do bootcamp e controle de presença por QR code."
        action={
          <MeetingFormModal
            cohorts={cohorts}
            modules={modules}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Novo encontro
              </Button>
            }
          />
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Encontros" value={meetings.length} />
        <StatCard label="Agendados" value={upcoming.length} />
        <StatCard
          label="Check-in aberto"
          value={openNow.length}
          tone={openNow.length > 0 ? "success" : "default"}
        />
        <StatCard label="Realizados" value={past.length} />
      </section>

      {openNow.length > 0 && (
        <section>
          <SectionHeader label="Agora" title="Check-in aberto" className="mb-3" />
          <div className="grid gap-3 lg:grid-cols-2">{openNow.map(renderCard)}</div>
        </section>
      )}

      <section>
        <SectionHeader label={`${upcoming.length} na agenda`} title="Próximos" className="mb-3" />

        {upcoming.length > 0 ? (
          <div className="grid gap-3 lg:grid-cols-2">{upcoming.map(renderCard)}</div>
        ) : (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="Nenhum encontro agendado"
            description="Crie o primeiro encontro presencial do bootcamp."
          />
        )}
      </section>

      {past.length > 0 && (
        <section>
          <SectionHeader label={`${past.length} realizados`} title="Anteriores" className="mb-3" />
          <div className="grid gap-3 lg:grid-cols-2">{past.map(renderCard)}</div>
        </section>
      )}
    </div>
  );
}
