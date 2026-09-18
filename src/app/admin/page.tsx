import {
  BookOpen,
  ClipboardCheck,
  Flag,
  Inbox,
  Layers,
  TrendingUp,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ModuleProgressChart, StatusChart } from "@/components/admin/charts";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress";
import { requireAdmin } from "@/lib/auth/session";
import { ACTIVITY_ICONS, type ActivityType } from "@/lib/domain/activity";
import { PARTICIPANT_STATUS_LABELS, type ParticipantStatus } from "@/lib/domain/enums";
import { formatRelative } from "@/lib/utils";
import { getPendingSubmissions } from "@/server/services/challenge.service";
import {
  getAdminOverview,
  getModuleCompletionSeries,
  getRecentActivity,
} from "@/server/services/stats.service";
import { getTeamRanking } from "@/server/services/team.service";

export const metadata: Metadata = { title: "Painel" };

const STATUS_COLORS: Record<ParticipantStatus, string> = {
  INSCRITO: "#6b6b75",
  APROVADO_PENEIRA: "#4ea8de",
  EM_IMERSAO: "#f5b301",
  APROVADO: "#34c98a",
  NAO_APROVADO: "#e5484d",
  DESLIGADO: "#34343d",
};

export default async function AdminDashboardPage() {
  await requireAdmin();

  const [overview, moduleSeries, activity, pending, teams] = await Promise.all([
    getAdminOverview(),
    getModuleCompletionSeries(),
    getRecentActivity(10),
    getPendingSubmissions(5),
    getTeamRanking(),
  ]);

  const statusSlices = (Object.keys(PARTICIPANT_STATUS_LABELS) as ParticipantStatus[]).map(
    (status) => ({
      name: PARTICIPANT_STATUS_LABELS[status],
      value: overview.participants.byStatus[status] ?? 0,
      color: STATUS_COLORS[status],
    }),
  );

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Visão geral"
        title="Painel da LARP"
        description="Acompanhamento do bootcamp e do processo seletivo."
        action={
          <LinkButton href="/admin/processo-seletivo" size="sm" variant="outline">
            Processo seletivo
          </LinkButton>
        }
      />

      {/* --------------------------------------------------------- indicadores */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Participantes"
          value={overview.participants.total}
          hint={`${overview.participants.active} ativos no processo`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Equipes"
          value={overview.teams.total}
          hint={`${overview.teams.withoutMembers} sem integrantes`}
          icon={<UsersRound className="h-4 w-4" />}
        />
        <StatCard
          label="Progresso médio"
          value={`${overview.progress.average}%`}
          hint={`${overview.progress.completedBootcamp} concluíram a trilha`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="gold"
        />
        <StatCard
          label="XP médio"
          value={overview.xp.average}
          hint={`${overview.xp.total} XP no total`}
          icon={<Zap className="h-4 w-4" />}
          tone="gold"
        />
      </section>

      {/* ------------------------------------------------------------ pendências */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/entregas">
          <StatCard
            label="Entregas pendentes"
            value={overview.pending.submissions}
            icon={<Inbox className="h-4 w-4" />}
            tone={overview.pending.submissions > 0 ? "warning" : "default"}
            className="h-full hover:border-gold-500/35"
          />
        </Link>
        <Link href="/admin/avaliacoes">
          <StatCard
            label="Avaliações pendentes"
            value={overview.pending.evaluations}
            hint="Participantes ativos sem avaliação"
            icon={<ClipboardCheck className="h-4 w-4" />}
            tone={overview.pending.evaluations > 0 ? "warning" : "default"}
            className="h-full hover:border-gold-500/35"
          />
        </Link>
        <StatCard
          label="Módulos publicados"
          value={overview.content.modules}
          hint={`${overview.content.lessons} conteúdos · ${overview.content.questions} questões`}
          icon={<Layers className="h-4 w-4" />}
        />
        <StatCard
          label="Desafios publicados"
          value={overview.content.challenges}
          icon={<Flag className="h-4 w-4" />}
        />
      </section>

      {/* --------------------------------------------------------------- gráficos */}
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardBody>
            <p className="label-tech mb-4">Participantes por módulo</p>
            <ModuleProgressChart data={moduleSeries} />
            <div className="mt-3 flex items-center gap-4 text-xs text-ink-dim">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-gold-500" /> Concluído
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-info" /> Em andamento
              </span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="label-tech mb-4">Status no processo</p>
            <StatusChart data={statusSlices} />
            <ul className="mt-3 space-y-1.5">
              {statusSlices
                .filter((slice) => slice.value > 0)
                .map((slice) => (
                  <li key={slice.name} className="flex items-center gap-2 text-xs">
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rounded-sm"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="flex-1 text-ink-muted">{slice.name}</span>
                    <span className="font-mono text-ink">{slice.value}</span>
                  </li>
                ))}
            </ul>
          </CardBody>
        </Card>
      </section>

      {/* ------------------------------------------------- fila + atividade */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <SectionHeader
            label={`${overview.pending.submissions} na fila`}
            title="Entregas aguardando avaliação"
            className="mb-3"
            action={
              <Link href="/admin/entregas" className="text-sm text-gold-400 hover:text-gold-300">
                Ver fila
              </Link>
            }
          />

          {pending.length > 0 ? (
            <div className="space-y-2">
              {pending.map((submission) => (
                <Link key={submission.id} href={`/admin/entregas/${submission.id}`}>
                  <Card interactive>
                    <CardBody className="flex items-center gap-3 py-3">
                      <Avatar
                        name={submission.team?.name ?? submission.user.fullName}
                        src={submission.user.avatarUrl}
                        size="sm"
                        color={submission.team?.color}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">
                          {submission.challenge.title}
                        </p>
                        <p className="truncate text-xs text-ink-dim">
                          {submission.team ? `Equipe ${submission.team.name}` : submission.user.fullName}
                          {submission.submittedAt && ` · ${formatRelative(submission.submittedAt)}`}
                        </p>
                      </div>
                      <Badge tone="info">Avaliar</Badge>
                    </CardBody>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Inbox className="h-5 w-5" />}
              title="Nenhuma entrega pendente"
              description="Tudo avaliado por aqui."
            />
          )}
        </div>

        <div>
          <SectionHeader label="Tempo real" title="Atividade recente" className="mb-3" />

          {activity.length > 0 ? (
            <Card>
              <CardBody className="py-2">
                <ol className="divide-y divide-line/60">
                  {activity.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-3 py-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-overlay text-ink-dim">
                        <Icon
                          name={ACTIVITY_ICONS[entry.type as ActivityType] ?? "zap"}
                          className="h-3.5 w-3.5"
                          fallback="zap"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink">
                          <Link
                            href={`/admin/participantes/${entry.user.id}`}
                            className="font-medium hover:text-gold-400"
                          >
                            {entry.user.fullName}
                          </Link>
                        </p>
                        <p className="truncate text-xs text-ink-muted">{entry.message}</p>
                      </div>
                      <span className="shrink-0 text-xs text-ink-dim">
                        {formatRelative(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          ) : (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="Nenhuma atividade registrada"
            />
          )}
        </div>
      </section>

      {/* ------------------------------------------------------- ranking equipes */}
      {teams.length > 0 && (
        <section>
          <SectionHeader label="Desempenho" title="Equipes" className="mb-3" />

          <Card>
            <CardBody className="space-y-3">
              {teams.slice(0, 8).map((team) => {
                const max = teams[0]?.xp || 1;

                return (
                  <div key={team.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <Link
                        href={`/admin/equipes/${team.id}`}
                        className="truncate text-ink-muted hover:text-gold-400"
                      >
                        {team.position}. {team.name}
                      </Link>
                      <span className="shrink-0 font-mono text-xs text-ink-dim">
                        {team.memberCount} · {team.challengesApproved} desafios · {team.xp} XP
                      </span>
                    </div>
                    <ProgressBar value={(team.xp / max) * 100} size="sm" />
                  </div>
                );
              })}
            </CardBody>
          </Card>
        </section>
      )}
    </div>
  );
}
