import { Crown, Flag, Trophy, Users, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { JoinTeamForm } from "@/components/team/join-team-form";
import { TeamWall } from "@/components/team/team-wall";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import {
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  TEAM_MEMBER_ROLE_LABELS,
  type SubmissionStatus,
  type TeamMemberRole,
} from "@/lib/domain/enums";
import { describeDeadline, formatNumber, hexToRgba } from "@/lib/utils";
import { getAnnouncementsForUser } from "@/server/services/announcement.service";
import { getTeamOverview, getTeamRanking } from "@/server/services/team.service";

export const metadata: Metadata = { title: "Equipe" };

export default async function TeamPage() {
  const user = await requireUser("/equipe");

  if (!user.teamId) {
    return (
      <div className="space-y-6">
        <SectionHeader
          label="Equipes"
          title="Minha equipe"
          description="As equipes são formadas pela organização da LARP."
        />
        <JoinTeamForm />
      </div>
    );
  }

  const [overview, ranking, announcements] = await Promise.all([
    getTeamOverview(user.teamId),
    getTeamRanking(),
    getAnnouncementsForUser(user.id, { limit: 5 }),
  ]);

  if (!overview) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" />}
        title="Equipe não encontrada"
        description="Fale com a organização da LARP."
      />
    );
  }

  const { team, submissions, totalXp, approvedChallenges } = overview;
  const position = ranking.find((entry) => entry.id === team.id)?.position ?? null;
  const teamAnnouncements = announcements.filter(
    (announcement) => announcement.audience === "TEAM",
  );

  return (
    <div className="space-y-8">
      {/* ----------------------------------------------------------- cabeçalho */}
      <Card
        notched
        className="border-transparent"
        style={{
          backgroundColor: hexToRgba(team.color, 0.06),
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
                {team.cohort && (
                  <p className="mt-1 text-sm text-ink-muted">Turma {team.cohort.name}</p>
                )}
              </div>
            </div>

            {position && (
              <div className="text-right">
                <p className="label-tech">Ranking de equipes</p>
                <p className="font-display text-2xl font-bold text-gold-400">#{position}</p>
              </div>
            )}
          </div>

          {team.description && (
            <p className="mt-4 text-sm text-ink-muted">{team.description}</p>
          )}
        </CardBody>
      </Card>

      {/* --------------------------------------------------------- indicadores */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="XP da equipe" value={totalXp} icon={<Zap className="h-4 w-4" />} tone="gold" />
        <StatCard
          label="Desafios concluídos"
          value={approvedChallenges}
          icon={<Flag className="h-4 w-4" />}
          tone="success"
        />
        <StatCard label="Integrantes" value={team.members.length} icon={<Users className="h-4 w-4" />} />
        <StatCard
          label="Posição"
          value={position ? `#${position}` : "—"}
          icon={<Trophy className="h-4 w-4" />}
          tone="gold"
        />
      </section>

      {/* --------------------------------------------------------- integrantes */}
      <section>
        <SectionHeader label={`${team.members.length} pessoas`} title="Integrantes" />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.members.map((member) => {
            const isMe = member.userId === user.id;

            return (
              <Card key={member.id} accent={isMe}>
                <CardBody className="flex items-center gap-3 py-4">
                  <Avatar
                    name={member.user.fullName}
                    src={member.user.avatarUrl}
                    size="md"
                    color={team.color}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-medium text-ink">
                      {member.user.fullName}
                      {member.role === "LEADER" && (
                        <Crown className="h-3.5 w-3.5 shrink-0 text-gold-500" aria-label="Líder" />
                      )}
                    </p>
                    <p className="truncate text-xs text-ink-dim">
                      {member.user.course ?? `@${member.user.username}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm text-gold-400">
                      {formatNumber(member.user.xp)}
                    </p>
                    <p className="label-tech text-[0.5625rem]">
                      {TEAM_MEMBER_ROLE_LABELS[member.role as TeamMemberRole]}
                    </p>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>

      {/* ------------------------------------------------- desafios da equipe */}
      <section>
        <SectionHeader label="Trabalho conjunto" title="Desafios da equipe" />

        {submissions.length > 0 ? (
          <div className="space-y-3">
            {submissions.map((submission) => {
              const status = submission.status as SubmissionStatus;
              const deadline = describeDeadline(submission.challenge.dueAt);

              return (
                <Link
                  key={submission.id}
                  href={`/desafios/${submission.challenge.slug}`}
                  className="block"
                >
                  <Card interactive>
                    <CardBody className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">
                          {submission.challenge.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-dim">{deadline.label}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {submission.score !== null && (
                          <span className="font-mono text-xs text-ink-muted">
                            {submission.score.toFixed(1)}/5
                          </span>
                        )}
                        <Badge tone={SUBMISSION_STATUS_TONES[status]}>
                          {SUBMISSION_STATUS_LABELS[status]}
                        </Badge>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Flag className="h-5 w-5" />}
            title="Nenhuma entrega de equipe ainda"
            description="Quando a equipe registrar a entrega de um desafio, ela aparece aqui."
          />
        )}
      </section>

      {/* -------------------------------------------------------------- avisos */}
      {teamAnnouncements.length > 0 && (
        <section>
          <SectionHeader label="Direcionados à equipe" title="Avisos" />
          <div className="space-y-3">
            {teamAnnouncements.map((announcement) => (
              <Card key={announcement.id}>
                <CardBody className="py-4">
                  <p className="font-medium text-ink">{announcement.title}</p>
                  <p className="mt-1.5 text-sm whitespace-pre-line text-ink-muted">
                    {announcement.body}
                  </p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* --------------------------------------------------------------- mural */}
      <section>
        <SectionHeader label="Comunicação" title="Mural da equipe" />
        <TeamWall posts={team.posts} />
      </section>

      {/* ------------------------------------------------------------ progresso */}
      <section>
        <SectionHeader label="Comparativo" title="Evolução das equipes" />
        <Card>
          <CardBody className="space-y-3">
            {ranking.slice(0, 6).map((entry) => {
              const max = ranking[0]?.xp || 1;
              const isMine = entry.id === team.id;

              return (
                <div key={entry.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className={isMine ? "font-medium text-gold-300" : "text-ink-muted"}>
                      {entry.position}. {entry.name}
                      {isMine && " (você)"}
                    </span>
                    <span className="font-mono text-xs text-ink-dim">
                      {formatNumber(entry.xp)} XP
                    </span>
                  </div>
                  <ProgressBar
                    value={(entry.xp / max) * 100}
                    size="sm"
                    tone={isMine ? "gold" : "info"}
                  />
                </div>
              );
            })}
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
