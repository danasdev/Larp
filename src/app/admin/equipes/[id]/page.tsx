import { ArrowLeft, Flag, KeyRound, Pencil, Users, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  AssignMemberModal,
  DeleteTeamButton,
  EditTeamModal,
  RegeneratePinModal,
  RemoveMemberButton,
  TeamStatusButton,
  type TeamValues,
} from "@/components/admin/team-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard } from "@/components/ui/data";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  TEAM_STATUS_LABELS,
  type SubmissionStatus,
  type TeamStatus,
} from "@/lib/domain/enums";
import { formatDate, formatNumber, hexToRgba } from "@/lib/utils";
import { getTeamOverview, getTeamRanking } from "@/server/services/team.service";

export async function generateMetadata({
  params,
}: PageProps<"/admin/equipes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const team = await db.team.findUnique({ where: { id }, select: { name: true } });

  return { title: team?.name ?? "Equipe" };
}

export default async function AdminTeamPage({ params }: PageProps<"/admin/equipes/[id]">) {
  await requirePermission("teams.manage");
  const { id } = await params;

  const [overview, ranking, cohorts, candidates] = await Promise.all([
    getTeamOverview(id),
    getTeamRanking(),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.user.findMany({
      where: { role: "PARTICIPANT", active: true },
      orderBy: { fullName: "asc" },
      select: {
        id: true,
        fullName: true,
        teamMembership: { select: { team: { select: { id: true, name: true } } } },
      },
    }),
  ]);

  if (!overview) notFound();

  const { team, submissions, totalXp, approvedChallenges } = overview;
  const position = ranking.find((entry) => entry.id === team.id)?.position ?? null;
  const status = team.status as TeamStatus;

  const values: TeamValues = {
    id: team.id,
    code: team.code,
    name: team.name,
    description: team.description,
    color: team.color,
    emblem: team.emblem,
    maxMembers: team.maxMembers,
    cohortId: team.cohortId,
    status: team.status,
  };

  const assignable = candidates
    .filter((candidate) => candidate.teamMembership?.team.id !== team.id)
    .map((candidate) => ({
      id: candidate.id,
      fullName: candidate.fullName,
      teamName: candidate.teamMembership?.team.name ?? null,
    }));

  return (
    <div className="space-y-8">
      <Link
        href="/admin/equipes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Equipes
      </Link>

      <Card
        notched
        className="border-transparent"
        style={{
          backgroundColor: hexToRgba(team.color, 0.05),
          borderColor: hexToRgba(team.color, 0.3),
        }}
      >
        <CardBody>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <span
                aria-hidden
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border text-2xl"
                style={{
                  backgroundColor: hexToRgba(team.color, 0.14),
                  borderColor: hexToRgba(team.color, 0.35),
                }}
              >
                {team.emblem ?? <Users className="h-6 w-6" style={{ color: team.color }} />}
              </span>

              <div className="min-w-0">
                <p className="label-tech">Equipe {team.code}</p>
                <h1 className="font-display text-2xl font-semibold">{team.name}</h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge
                    tone={status === "OPEN" ? "success" : status === "LOCKED" ? "warning" : "muted"}
                  >
                    {TEAM_STATUS_LABELS[status]}
                  </Badge>
                  {team.cohort && <Badge tone="neutral">{team.cohort.name}</Badge>}
                  {position && <Badge tone="gold">#{position} no ranking</Badge>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <EditTeamModal
                team={values}
                cohorts={cohorts}
                trigger={
                  <Button size="sm" variant="secondary">
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                }
              />
              <TeamStatusButton teamId={team.id} status={team.status} />
              <DeleteTeamButton teamId={team.id} />
            </div>
          </div>

          {team.description && <p className="mt-4 text-sm text-ink-muted">{team.description}</p>}
        </CardBody>
      </Card>

      {/* --------------------------------------------------------------- PIN */}
      <section>
        <SectionHeader label="Acesso" title="PIN da equipe" className="mb-3" />

        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" />
              <div>
                <p className="text-sm text-ink">
                  O PIN é armazenado com hash e não pode ser consultado depois de criado.
                </p>
                <p className="mt-1 text-xs text-ink-dim">
                  Última alteração em {formatDate(team.pinUpdatedAt)}. Se ninguém tiver o PIN,
                  gere um novo e distribua para a equipe.
                </p>
              </div>
            </div>

            <RegeneratePinModal teamId={team.id} />
          </CardBody>
        </Card>
      </section>

      {/* -------------------------------------------------------- indicadores */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="XP da equipe" value={totalXp} icon={<Zap className="h-4 w-4" />} tone="gold" />
        <StatCard
          label="Desafios aprovados"
          value={approvedChallenges}
          icon={<Flag className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          label="Integrantes"
          value={`${team.members.length}/${team.maxMembers}`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard label="Posição" value={position ? `#${position}` : "—"} tone="gold" />
      </section>

      {/* --------------------------------------------------------- integrantes */}
      <section>
        <SectionHeader
          label={`${team.members.length} pessoas`}
          title="Integrantes"
          className="mb-3"
          action={<AssignMemberModal teamId={team.id} candidates={assignable} />}
        />

        {team.members.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {team.members.map((member) => (
              <Card key={member.id}>
                <CardBody className="flex items-center gap-3 py-3">
                  <Link href={`/admin/participantes/${member.userId}`} className="shrink-0">
                    <Avatar
                      name={member.user.fullName}
                      src={member.user.avatarUrl}
                      size="md"
                      color={team.color}
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/participantes/${member.userId}`}
                      className="block truncate font-medium text-ink hover:text-gold-400"
                    >
                      {member.user.fullName}
                    </Link>
                    <p className="truncate text-xs text-ink-dim">
                      {member.user.course ?? `@${member.user.username}`} ·{" "}
                      {formatNumber(member.user.xp)} XP
                    </p>
                  </div>

                  <RemoveMemberButton teamId={team.id} userId={member.userId} />
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <Alert tone="warning" title="Equipe sem integrantes">
            Distribua o PIN aos participantes ou adicione integrantes manualmente.
          </Alert>
        )}
      </section>

      {/* ------------------------------------------------------------ entregas */}
      <section>
        <SectionHeader
          label={`${submissions.length} entregas`}
          title="Desafios da equipe"
          className="mb-3"
        />

        {submissions.length > 0 ? (
          <div className="space-y-2">
            {submissions.map((submission) => {
              const submissionStatus = submission.status as SubmissionStatus;

              return (
                <Link key={submission.id} href={`/admin/entregas/${submission.id}`}>
                  <Card interactive>
                    <CardBody className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <p className="min-w-0 truncate text-sm font-medium text-ink">
                        {submission.challenge.title}
                      </p>
                      <div className="flex items-center gap-2">
                        {submission.score !== null && (
                          <span className="font-mono text-xs text-ink-muted">
                            {submission.score.toFixed(1)}/5
                          </span>
                        )}
                        <Badge tone={SUBMISSION_STATUS_TONES[submissionStatus]}>
                          {SUBMISSION_STATUS_LABELS[submissionStatus]}
                        </Badge>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState title="Nenhuma entrega de equipe registrada" />
        )}
      </section>

      {/* --------------------------------------------------------------- mural */}
      {team.posts.length > 0 && (
        <section>
          <SectionHeader label="Comunicação" title="Mural da equipe" className="mb-3" />

          <Card>
            <CardBody className="py-2">
              <ol className="divide-y divide-line/60">
                {team.posts.map((post) => (
                  <li key={post.id} className="py-3">
                    <p className="text-sm text-ink-muted">{post.body}</p>
                    <p className="mt-1 text-xs text-ink-dim">
                      {post.author.fullName} · {formatDate(post.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </section>
      )}
    </div>
  );
}
