import { CalendarClock, Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  CohortFormModal,
  DeleteCohortButton,
  type CohortValues,
} from "@/components/admin/people-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { SHIFT_LABELS, type Shift } from "@/lib/domain/enums";

export const metadata: Metadata = { title: "Turmas" };

export default async function AdminCohortsPage() {
  await requirePermission("cohorts.manage");

  const [cohorts, unassigned] = await Promise.all([
    db.cohort.findMany({
      orderBy: [{ shift: "asc" }, { name: "asc" }],
      include: {
        members: {
          where: { role: "PARTICIPANT" },
          select: { id: true, fullName: true, avatarUrl: true },
          orderBy: { fullName: "asc" },
        },
        _count: { select: { members: true, teams: true } },
      },
    }),
    db.user.findMany({
      where: { role: "PARTICIPANT", cohortId: null },
      select: { id: true, fullName: true, avatarUrl: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const toValues = (cohort: (typeof cohorts)[number]): CohortValues => ({
    id: cohort.id,
    code: cohort.code,
    name: cohort.name,
    shift: cohort.shift,
    startTime: cohort.startTime,
    endTime: cohort.endTime,
    description: cohort.description,
    active: cohort.active,
  });

  return (
    <div className="space-y-8">
      <div>
        <SectionHeader
          label={`${cohorts.length} turmas`}
          title="Turmas"
          description="Organize os participantes por turno e horário do bootcamp."
          action={
            <CohortFormModal
              trigger={
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Nova turma
                </Button>
              }
            />
          }
        />

        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Turmas" value={cohorts.length} />
          <StatCard
            label="Participantes alocados"
            value={cohorts.reduce((total, cohort) => total + cohort.members.length, 0)}
          />
          <StatCard
            label="Sem turma"
            value={unassigned.length}
            tone={unassigned.length > 0 ? "warning" : "default"}
          />
          <StatCard
            label="Equipes vinculadas"
            value={cohorts.reduce((total, cohort) => total + cohort._count.teams, 0)}
          />
        </div>

        {cohorts.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="Nenhuma turma criada"
            description="Crie turmas para separar os participantes entre manhã e tarde."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {cohorts.map((cohort) => (
              <Card key={cohort.id}>
                <CardBody>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm text-gold-600">{cohort.code}</span>
                        <Badge tone="neutral">{SHIFT_LABELS[cohort.shift as Shift]}</Badge>
                        {!cohort.active && <Badge tone="muted">Inativa</Badge>}
                      </div>

                      <h3 className="mt-1.5 font-display text-lg font-semibold text-ink">
                        {cohort.name}
                      </h3>

                      {(cohort.startTime || cohort.endTime) && (
                        <p className="mt-1 font-mono text-sm text-ink-muted">
                          {cohort.startTime ?? "—"} — {cohort.endTime ?? "—"}
                        </p>
                      )}

                      {cohort.description && (
                        <p className="mt-2 text-sm text-ink-muted">{cohort.description}</p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <CohortFormModal
                        cohort={toValues(cohort)}
                        trigger={
                          <Button variant="ghost" size="sm" title="Editar">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                      <DeleteCohortButton cohortId={cohort.id} />
                    </div>
                  </div>

                  <div className="mt-4 border-t border-line pt-3">
                    <p className="label-tech mb-2">
                      {cohort.members.length} participante(s) · {cohort._count.teams} equipe(s)
                    </p>

                    {cohort.members.length > 0 ? (
                      <ul className="flex flex-wrap gap-1.5">
                        {cohort.members.slice(0, 12).map((member) => (
                          <li key={member.id}>
                            <Link href={`/admin/participantes/${member.id}`} title={member.fullName}>
                              <Avatar name={member.fullName} src={member.avatarUrl} size="xs" />
                            </Link>
                          </li>
                        ))}
                        {cohort.members.length > 12 && (
                          <li className="text-xs text-ink-dim">
                            +{cohort.members.length - 12}
                          </li>
                        )}
                      </ul>
                    ) : (
                      <p className="text-xs text-ink-dim">Nenhum participante nesta turma.</p>
                    )}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>

      {unassigned.length > 0 && (
        <section>
          <SectionHeader
            label={`${unassigned.length} participantes`}
            title="Sem turma"
            description="Edite o participante para atribuir uma turma."
            className="mb-3"
          />

          <Card>
            <CardBody>
              <ul className="flex flex-wrap gap-2">
                {unassigned.map((participant) => (
                  <li key={participant.id}>
                    <Link
                      href={`/admin/participantes/${participant.id}`}
                      className="flex items-center gap-2 rounded-lg border border-line bg-void px-2.5 py-1.5 text-sm text-ink-muted transition-colors hover:border-gold-500/35 hover:text-ink"
                    >
                      <Avatar
                        name={participant.fullName}
                        src={participant.avatarUrl}
                        size="xs"
                      />
                      {participant.fullName}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </section>
      )}
    </div>
  );
}
