import { ClipboardCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/admin/filters";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard, TeamChip } from "@/components/ui/data";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { PARTICIPANT_STATUS_LABELS, type ParticipantStatus } from "@/lib/domain/enums";
import { formatNumber } from "@/lib/utils";
import { getSelectionRows } from "@/server/services/stats.service";

export const metadata: Metadata = { title: "Avaliações" };

export default async function AdminEvaluationsPage({
  searchParams,
}: PageProps<"/admin/avaliacoes">) {
  await requirePermission("evaluations.view");

  const params = await searchParams;
  const pendingOnly = params.pendentes === "1";

  const [rows, cohorts, teams] = await Promise.all([
    getSelectionRows({
      search: typeof params.q === "string" ? params.q : undefined,
      cohortId: typeof params.cohortId === "string" ? params.cohortId : undefined,
      teamId: typeof params.teamId === "string" ? params.teamId : undefined,
      status: typeof params.status === "string" ? params.status : undefined,
    }),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.team.findMany({ orderBy: { code: "asc" }, select: { id: true, name: true } }),
  ]);

  const visible = pendingOnly ? rows.filter((row) => row.evaluations === 0) : rows;
  const pendingCount = rows.filter((row) => row.evaluations === 0).length;
  const evaluated = rows.length - pendingCount;

  return (
    <div>
      <SectionHeader
        label={`${rows.length} candidatos`}
        title="Avaliações"
        description="Registre a leitura da organização sobre cada participante."
      />

      <Alert tone="info" className="mb-5">
        A avaliação é qualitativa e independente do XP. Um participante com pontuação alta pode
        ter avaliação fraca — e o contrário também é comum e esperado.
      </Alert>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Candidatos" value={rows.length} />
        <StatCard label="Avaliados" value={evaluated} tone="success" />
        <StatCard
          label="Sem avaliação"
          value={pendingCount}
          tone={pendingCount > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Cobertura"
          value={`${rows.length === 0 ? 0 : Math.round((evaluated / rows.length) * 100)}%`}
          tone="gold"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <LinkButton
          href="/admin/avaliacoes"
          size="sm"
          variant={pendingOnly ? "ghost" : "secondary"}
        >
          Todos
        </LinkButton>
        <LinkButton
          href="/admin/avaliacoes?pendentes=1"
          size="sm"
          variant={pendingOnly ? "secondary" : "ghost"}
        >
          Somente pendentes ({pendingCount})
        </LinkButton>
      </div>

      <FilterBar
        searchPlaceholder="Buscar candidato…"
        filters={[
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
          {
            name: "status",
            label: "Todos os status",
            options: (Object.keys(PARTICIPANT_STATUS_LABELS) as ParticipantStatus[]).map((key) => ({
              value: key,
              label: PARTICIPANT_STATUS_LABELS[key],
            })),
          },
        ]}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="Nenhum candidato encontrado"
          description={pendingOnly ? "Todos os candidatos já foram avaliados." : undefined}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((row) => (
            <Link key={row.id} href={`/admin/participantes/${row.id}`}>
              <Card interactive className="h-full">
                <CardBody className="flex h-full flex-col">
                  <div className="flex items-start gap-3">
                    <Avatar name={row.fullName} src={row.avatarUrl} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{row.fullName}</p>
                      <p className="truncate text-xs text-ink-dim">
                        {row.course ?? `@${row.username}`}
                      </p>
                    </div>
                    {row.evaluationAverage !== null ? (
                      <Badge tone="gold">{row.evaluationAverage.toFixed(1)}/5</Badge>
                    ) : (
                      <Badge tone="warning">Pendente</Badge>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-dim">
                    {row.team && <TeamChip name={row.team.name} color={row.team.color} />}
                    {row.cohort && <span>{row.cohort.name}</span>}
                  </div>

                  <div className="mt-auto pt-4">
                    <div className="mb-1 flex items-baseline justify-between text-xs">
                      <span className="text-ink-dim">Evolução na trilha</span>
                      <span className="font-mono text-gold-400">
                        {row.progress}% · {formatNumber(row.xp)} XP
                      </span>
                    </div>
                    <ProgressBar value={row.progress} size="sm" />
                  </div>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
