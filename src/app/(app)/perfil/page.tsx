import { Award, Flag, Layers, Star, Zap } from "lucide-react";
import type { Metadata } from "next";

import { PasswordForm, ProfileForm } from "@/components/profile/profile-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard, TeamChip } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar, ProgressRing, StepTrail } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ACTIVITY_ICONS, ACTIVITY_LABELS, type ActivityType } from "@/lib/domain/activity";
import {
  EVALUATION_SCALE,
  PARTICIPANT_STATUS_LABELS,
  PARTICIPANT_STATUS_TONES,
  type ParticipantStatus,
} from "@/lib/domain/enums";
import { parseStringList } from "@/lib/json";
import { formatDate, formatDateTime, formatNumber, formatRelative } from "@/lib/utils";
import { getAchievementsForUser } from "@/server/services/achievement.service";
import { getUserActivity } from "@/server/services/activity.service";
import { getCriteriaAverages, getEvaluationsForUser } from "@/server/services/evaluation.service";
import { getLevelInfo } from "@/server/services/level.service";
import { getBootcampProgress } from "@/server/services/progress.service";
import { getQuestionSummary } from "@/server/services/question.service";
import { getXpHistory } from "@/server/services/xp.service";

export const metadata: Metadata = { title: "Perfil" };

const JOURNEY = ["Inscrição", "Acolhimento", "Aprendizado", "Desafios", "Equipe", "Avaliação"];

/** Etapa da jornada correspondente ao status atual do participante. */
function journeyIndex(status: string, progressPercent: number): number {
  if (status === "INSCRITO") return 0;
  if (status === "APROVADO_PENEIRA") return 1;
  if (status === "APROVADO" || status === "NAO_APROVADO") return 5;
  if (progressPercent >= 60) return 4;
  if (progressPercent >= 25) return 3;
  return 2;
}

export default async function ProfilePage() {
  const sessionUser = await requireUser("/perfil");

  const [user, progress, level, achievements, activity, evaluations, criteria, xpHistory, questions] =
    await Promise.all([
      db.user.findUniqueOrThrow({
        where: { id: sessionUser.id },
        include: {
          cohort: true,
          teamMembership: { include: { team: true } },
        },
      }),
      getBootcampProgress(sessionUser.id),
      getLevelInfo(sessionUser.xp),
      getAchievementsForUser(sessionUser.id),
      getUserActivity(sessionUser.id, 25),
      getEvaluationsForUser(sessionUser.id),
      getCriteriaAverages(sessionUser.id),
      getXpHistory(sessionUser.id, 12),
      getQuestionSummary(sessionUser.id),
    ]);

  const unlocked = achievements.filter((achievement) => achievement.isUnlocked);
  const interests = parseStringList(user.interests);
  const team = user.teamMembership?.team ?? null;

  const approvedChallenges = await db.challengeSubmission.count({
    where: {
      status: "APPROVED",
      OR: [{ userId: user.id }, ...(team ? [{ teamId: team.id }] : [])],
    },
  });

  const evaluatedCriteria = criteria.filter((criterion) => criterion.count > 0);

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------------- cabeçalho */}
      <Card accent notched>
        <CardBody>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar name={user.fullName} src={user.avatarUrl} size="xl" ring />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold">{user.fullName}</h1>
                <Badge tone={PARTICIPANT_STATUS_TONES[user.status as ParticipantStatus]}>
                  {PARTICIPANT_STATUS_LABELS[user.status as ParticipantStatus]}
                </Badge>
              </div>

              <p className="mt-1 font-mono text-sm text-ink-dim">@{user.username}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-muted">
                {user.course && <span>{user.course}</span>}
                {user.period && <span>{user.period}</span>}
                {user.cohort && <span>Turma {user.cohort.name}</span>}
                {team && <TeamChip name={team.name} color={team.color} />}
              </div>

              {user.bio && <p className="mt-3 text-sm text-ink-muted">{user.bio}</p>}

              {interests.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {interests.map((interest) => (
                    <Badge key={interest} tone="neutral">
                      {interest}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <ProgressRing value={level.progressPercent} size={92}>
              <span className="font-display text-lg font-bold text-gold-300">{level.level}</span>
              <span className="label-tech text-[0.5rem]">nível</span>
            </ProgressRing>
          </div>
        </CardBody>
      </Card>

      {/* ---------------------------------------------------------- minha evolução */}
      <section>
        <SectionHeader
          label="Acompanhamento"
          title="Minha Evolução"
          description="O que a LARP observa não é só onde você chegou, mas o quanto você avançou."
        />

        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-5">
              <StepTrail
                steps={JOURNEY}
                currentIndex={journeyIndex(user.status, progress.percent)}
              />

              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="label-tech">Progresso do bootcamp</span>
                  <span className="font-mono text-sm text-gold-400">{progress.percent}%</span>
                </div>
                <ProgressBar value={progress.percent} segmented size="lg" />
                <p className="mt-2 text-sm text-ink-muted">
                  {progress.modulesCompleted} de {progress.modulesTotal} módulos concluídos
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="label-tech">
                    Nível {level.level} — {level.name}
                  </span>
                  <span className="font-mono text-sm text-gold-400">
                    {level.isMaxLevel
                      ? `${formatNumber(user.xp)} XP`
                      : `${formatNumber(level.xpIntoLevel)} / ${formatNumber(level.xpForNextLevel!)} XP`}
                  </span>
                </div>
                <ProgressBar value={level.progressPercent} />
                {!level.isMaxLevel && (
                  <p className="mt-2 text-sm text-ink-muted">
                    Faltam {formatNumber(level.nextLevelAtXp! - user.xp)} XP para{" "}
                    {level.nextLevelName}.
                  </p>
                )}
              </div>
            </CardBody>
          </Card>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="XP total" value={user.xp} icon={<Zap className="h-4 w-4" />} tone="gold" />
            <StatCard
              label="Módulos"
              value={`${progress.modulesCompleted}/${progress.modulesTotal}`}
              icon={<Layers className="h-4 w-4" />}
            />
            <StatCard
              label="Desafios"
              value={approvedChallenges}
              icon={<Flag className="h-4 w-4" />}
              tone="success"
            />
            <StatCard
              label="Questões corretas"
              value={`${questions.solved}/${questions.total}`}
              hint={`${questions.accuracy}% de acerto em ${questions.attempts} tentativas`}
              icon={<Star className="h-4 w-4" />}
            />
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- avaliações */}
      {evaluatedCriteria.length > 0 && (
        <section>
          <SectionHeader
            label={`${evaluations.length} registro(s)`}
            title="Avaliações recebidas"
            description="Como a organização vem acompanhando seu desenvolvimento."
          />

          <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            <Card>
              <CardBody className="space-y-3">
                {evaluatedCriteria.map((criterion) => (
                  <div key={criterion.criterionId}>
                    <div className="mb-1 flex items-baseline justify-between text-sm">
                      <span className="text-ink-muted">{criterion.label}</span>
                      <span className="font-mono text-gold-400">
                        {criterion.average.toFixed(1)}/5
                      </span>
                    </div>
                    <ProgressBar value={(criterion.average / 5) * 100} size="sm" />
                  </div>
                ))}

                <p className="border-t border-line pt-3 text-xs text-ink-dim">
                  Escala: {EVALUATION_SCALE.map((item) => `${item.score} ${item.label}`).join(" · ")}
                </p>
              </CardBody>
            </Card>

            <div className="space-y-3">
              {evaluations
                .filter((evaluation) => evaluation.note)
                .slice(0, 4)
                .map((evaluation) => (
                  <Card key={evaluation.id}>
                    <CardBody className="py-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="label-tech">
                          {evaluation.evaluator.fullName} · {formatDate(evaluation.createdAt)}
                        </p>
                        {evaluation.average !== null && (
                          <Badge tone="gold">{evaluation.average.toFixed(1)}/5</Badge>
                        )}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {evaluation.note}
                      </p>
                    </CardBody>
                  </Card>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* --------------------------------------------------------- conquistas */}
      <section>
        <SectionHeader
          label={`${unlocked.length}/${achievements.length}`}
          title="Conquistas"
        />

        {unlocked.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {unlocked.map((achievement) => (
              <Card key={achievement.id} accent>
                <CardBody className="text-center">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-400">
                    <Icon name={achievement.icon} className="h-4 w-4" fallback="award" />
                  </span>
                  <p className="mt-2 text-xs font-medium text-ink">{achievement.name}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Award className="h-5 w-5" />}
            title="Nenhuma conquista ainda"
            description="Complete conteúdos, questões e desafios para desbloquear as primeiras."
          />
        )}
      </section>

      {/* ------------------------------------------------------------ histórico */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <SectionHeader label="Registro" title="Histórico de atividades" className="mb-3" />

          {activity.length > 0 ? (
            <Card>
              <CardBody className="space-y-0 py-2">
                <ol className="divide-y divide-line/60">
                  {activity.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-3 py-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-overlay text-ink-dim">
                        <Icon
                          name={ACTIVITY_ICONS[entry.type as ActivityType] ?? "zap"}
                          className="h-3.5 w-3.5"
                          fallback="zap"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-ink">{entry.message}</p>
                        <p className="mt-0.5 text-xs text-ink-dim">
                          {ACTIVITY_LABELS[entry.type as ActivityType] ?? entry.type} ·{" "}
                          {formatRelative(entry.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          ) : (
            <EmptyState title="Sem atividades registradas" />
          )}
        </div>

        <div>
          <SectionHeader label="Pontuação" title="Movimentações de XP" className="mb-3" />

          {xpHistory.length > 0 ? (
            <Card>
              <CardBody className="py-2">
                <ol className="divide-y divide-line/60">
                  {xpHistory.map((entry) => (
                    <li key={entry.id} className="flex items-center gap-3 py-3">
                      <span
                        className={`font-mono text-sm tabular-nums ${
                          entry.amount >= 0 ? "text-success" : "text-danger"
                        }`}
                      >
                        {entry.amount > 0 ? "+" : ""}
                        {entry.amount}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink">{entry.description}</p>
                        <p className="text-xs text-ink-dim">
                          {formatDateTime(entry.createdAt)}
                          {entry.createdBy && ` · por ${entry.createdBy.fullName}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          ) : (
            <EmptyState title="Nenhum XP registrado ainda" />
          )}
        </div>
      </section>

      {/* -------------------------------------------------------------- edição */}
      <section>
        <SectionHeader label="Conta" title="Editar meus dados" />
        <div className="space-y-4">
          <ProfileForm
            values={{
              fullName: user.fullName,
              phone: user.phone,
              course: user.course,
              period: user.period,
              availability: user.availability,
              priorExperience: user.priorExperience,
              bio: user.bio,
              avatarUrl: user.avatarUrl,
              avatarFileId: user.avatarFileId,
              interests,
            }}
          />

          <SectionHeader label="Segurança" title="Alterar senha" className="mt-8 mb-3" />
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
