import { Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/admin/filters";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard, Table, TableWrap, Td, Th, Tr, TeamChip } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  PARTICIPANT_STATUS_LABELS,
  PARTICIPANT_STATUS_TONES,
  type ParticipantStatus,
} from "@/lib/domain/enums";
import { formatNumber, percent } from "@/lib/utils";
import { getAdminOverview, getSelectionRows } from "@/server/services/stats.service";

export const metadata: Metadata = { title: "Processo Seletivo" };

export default async function SelectionOverviewPage({
  searchParams,
}: PageProps<"/admin/processo-seletivo">) {
  await requirePermission("participants.view");

  const params = await searchParams;
  const filters = {
    search: typeof params.q === "string" ? params.q : undefined,
    status: typeof params.status === "string" ? params.status : undefined,
    cohortId: typeof params.cohortId === "string" ? params.cohortId : undefined,
    teamId: typeof params.teamId === "string" ? params.teamId : undefined,
  };

  const [overview, rows, cohorts, teams, challengeStats] = await Promise.all([
    getAdminOverview(),
    getSelectionRows(filters),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.team.findMany({ orderBy: { code: "asc" }, select: { id: true, name: true } }),
    Promise.all([
      db.challengeSubmission.count({ where: { challenge: { published: true } } }),
      db.challengeSubmission.count({ where: { status: "APPROVED" } }),
    ]),
  ]);

  const [totalSubmissions, approvedSubmissions] = challengeStats;
  const byStatus = overview.participants.byStatus;

  const evaluated = rows.filter((row) => row.evaluations > 0).length;
  const averageEvaluation =
    rows.filter((row) => row.evaluationAverage !== null).length === 0
      ? null
      : rows
          .filter((row) => row.evaluationAverage !== null)
          .reduce((total, row) => total + (row.evaluationAverage ?? 0), 0) /
        rows.filter((row) => row.evaluationAverage !== null).length;

  const averageProgress =
    rows.length === 0
      ? 0
      : Math.round(rows.reduce((total, row) => total + row.progress, 0) / rows.length);

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Visão consolidada"
        title="Processo Seletivo"
        description="Números do funil, evolução média e situação de cada candidato."
      />

      {/* ------------------------------------------------------------- funil */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total de candidatos" value={overview.participants.total} />
        <StatCard
          label="Aprovados na peneira"
          value={byStatus.APROVADO_PENEIRA ?? 0}
          tone="gold"
        />
        <StatCard label="Em imersão" value={byStatus.EM_IMERSAO ?? 0} tone="gold" />
        <StatCard label="Aprovados" value={byStatus.APROVADO ?? 0} tone="success" />
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Equipes" value={overview.teams.total} />
        <StatCard
          label="Desafios concluídos"
          value={`${percent(approvedSubmissions, totalSubmissions)}%`}
          hint={`${approvedSubmissions} de ${totalSubmissions} entregas`}
          tone="success"
        />
        <StatCard
          label="Avaliações concluídas"
          value={`${percent(evaluated, rows.length)}%`}
          hint={`${evaluated} de ${rows.length} candidatos`}
          tone={evaluated < rows.length ? "warning" : "success"}
        />
        <StatCard
          label="Evolução média"
          value={`${averageProgress}%`}
          hint={
            averageEvaluation !== null
              ? `Avaliação média ${averageEvaluation.toFixed(1)}/5`
              : "Sem avaliações"
          }
          tone="gold"
        />
      </section>

      {/* -------------------------------------------------------- distribuição */}
      <Card>
        <CardBody>
          <p className="label-tech mb-4">Distribuição por status</p>

          <div className="space-y-3">
            {(Object.keys(PARTICIPANT_STATUS_LABELS) as ParticipantStatus[]).map((status) => {
              const count = byStatus[status] ?? 0;

              return (
                <div key={status}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span className="text-ink-muted">{PARTICIPANT_STATUS_LABELS[status]}</span>
                    <span className="font-mono text-xs text-ink-dim">
                      {count} · {percent(count, overview.participants.total)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={percent(count, overview.participants.total)}
                    size="sm"
                    tone={status === "APROVADO" ? "success" : "gold"}
                  />
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* ------------------------------------------------------------- tabela */}
      <section>
        <SectionHeader
          label={`${rows.length} candidatos listados`}
          title="Candidatos"
          className="mb-3"
        />

        <FilterBar
          searchPlaceholder="Buscar candidato…"
          filters={[
            {
              name: "status",
              label: "Todos os status",
              options: (Object.keys(PARTICIPANT_STATUS_LABELS) as ParticipantStatus[]).map(
                (key) => ({ value: key, label: PARTICIPANT_STATUS_LABELS[key] }),
              ),
            },
            {
              name: "cohortId",
              label: "Todas as turmas",
              options: cohorts.map((cohort) => ({ value: cohort.id, label: cohort.name })),
            },
            {
              name: "teamId",
              label: "Todas as equipes",
              options: teams.map((team) => ({ value: team.id, label: team.name })),
            },
          ]}
        />

        {rows.length === 0 ? (
          <EmptyState
            icon={<Star className="h-5 w-5" />}
            title="Nenhum candidato encontrado"
            description="Ajuste os filtros para ver outros recortes."
          />
        ) : (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Candidato</Th>
                  <Th>Turma</Th>
                  <Th>Equipe</Th>
                  <Th>Evolução</Th>
                  <Th>XP</Th>
                  <Th>Conquistas</Th>
                  <Th>Avaliação</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>
                      <Link
                        href={`/admin/participantes/${row.id}`}
                        className="flex items-center gap-3 transition-opacity hover:opacity-80"
                      >
                        <Avatar name={row.fullName} src={row.avatarUrl} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink">
                            {row.fullName}
                          </span>
                          <span className="block truncate text-xs text-ink-dim">
                            {row.course ?? `@${row.username}`}
                          </span>
                        </span>
                      </Link>
                    </Td>

                    <Td className="text-xs whitespace-nowrap text-ink-muted">
                      {row.cohort?.name ?? "—"}
                    </Td>

                    <Td>
                      {row.team ? (
                        <TeamChip name={row.team.name} color={row.team.color} className="text-xs" />
                      ) : (
                        <span className="text-xs text-ink-dim">—</span>
                      )}
                    </Td>

                    <Td className="min-w-32">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={row.progress} size="sm" className="w-16" />
                        <span className="font-mono text-xs text-ink-muted">{row.progress}%</span>
                      </div>
                    </Td>

                    <Td className="font-mono text-sm text-gold-400">{formatNumber(row.xp)}</Td>

                    <Td className="text-sm text-ink-muted">{row.achievements}</Td>

                    <Td>
                      {row.evaluationAverage !== null ? (
                        <Badge tone="gold">{row.evaluationAverage.toFixed(1)}/5</Badge>
                      ) : (
                        <span className="text-xs text-ink-dim">—</span>
                      )}
                    </Td>

                    <Td>
                      <Badge tone={PARTICIPANT_STATUS_TONES[row.status as ParticipantStatus]}>
                        {PARTICIPANT_STATUS_LABELS[row.status as ParticipantStatus]}
                      </Badge>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </section>
    </div>
  );
}
