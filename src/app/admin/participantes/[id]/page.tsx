import { ArrowLeft, CalendarCheck, ClipboardList, Flag, Layers, Pencil, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ToggleAchievementButton } from "@/components/admin/misc-forms";
import {
  EvaluationForm,
  NoteForm,
  ParticipantFormModal,
  XpAdjustForm,
  type ParticipantValues,
} from "@/components/admin/people-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard, TeamChip } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ACTIVITY_ICONS, ACTIVITY_LABELS, type ActivityType } from "@/lib/domain/activity";
import {
  PARTICIPANT_STATUS_LABELS,
  PARTICIPANT_STATUS_TONES,
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  type ParticipantStatus,
  type SubmissionStatus,
} from "@/lib/domain/enums";
import { hasPermission, ROLE_LABELS, type Role } from "@/lib/domain/roles";
import { parseStringList } from "@/lib/json";
import { formatDate, formatDateTime, formatNumber, formatRelative } from "@/lib/utils";
import { getAchievementsForUser } from "@/server/services/achievement.service";
import { getUserActivity } from "@/server/services/activity.service";
import { getApplication } from "@/server/services/application.service";
import { getAttendanceSummary } from "@/server/services/meeting.service";
import {
  getActiveCriteria,
  getCriteriaAverages,
  getEvaluationsForUser,
  getParticipantNotes,
} from "@/server/services/evaluation.service";
import { getLevelInfo } from "@/server/services/level.service";
import { getBootcampProgress } from "@/server/services/progress.service";
import { getQuestionSummary } from "@/server/services/question.service";
import { getXpHistory } from "@/server/services/xp.service";

export async function generateMetadata({
  params,
}: PageProps<"/admin/participantes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const user = await db.user.findUnique({ where: { id }, select: { fullName: true } });

  return { title: user?.fullName ?? "Participante" };
}

export default async function AdminParticipantPage({
  params,
}: PageProps<"/admin/participantes/[id]">) {
  const admin = await requirePermission("participants.view");
  const { id } = await params;

  const user = await db.user.findUnique({
    where: { id },
    include: {
      cohort: true,
      teamMembership: { include: { team: true } },
    },
  });

  if (!user) notFound();

  const [
    progress,
    level,
    achievements,
    activity,
    evaluations,
    averages,
    criteria,
    notes,
    xpHistory,
    questions,
    submissions,
    cohorts,
    application,
    attendance,
  ] = await Promise.all([
    getBootcampProgress(user.id),
    getLevelInfo(user.xp),
    getAchievementsForUser(user.id),
    getUserActivity(user.id, 30),
    getEvaluationsForUser(user.id),
    getCriteriaAverages(user.id),
    getActiveCriteria(),
    getParticipantNotes(user.id),
    getXpHistory(user.id, 20),
    getQuestionSummary(user.id),
    db.challengeSubmission.findMany({
      where: {
        OR: [
          { userId: user.id },
          ...(user.teamMembership ? [{ teamId: user.teamMembership.teamId }] : []),
        ],
      },
      orderBy: { updatedAt: "desc" },
      include: { challenge: { select: { title: true, scope: true } } },
    }),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getApplication(user.id),
    getAttendanceSummary(user.id),
  ]);

  const canManage = hasPermission(admin.role, "participants.manage");
  const canEvaluate = hasPermission(admin.role, "evaluations.manage");
  const canAdjustXp = hasPermission(admin.role, "xp.adjust");
  const canGrantAchievements = hasPermission(admin.role, "achievements.manage");

  const interests = parseStringList(user.interests);
  const unlocked = achievements.filter((achievement) => achievement.isUnlocked);
  const approved = submissions.filter((entry) => entry.status === "APPROVED").length;

  const values: ParticipantValues = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    course: user.course,
    period: user.period,
    availability: user.availability,
    cohortId: user.cohortId,
    active: user.active,
  };

  return (
    <div className="space-y-8">
      <Link
        href="/admin/participantes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Participantes
      </Link>

      {/* --------------------------------------------------------- cabeçalho */}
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
                <Badge tone="neutral">{ROLE_LABELS[user.role as Role] ?? user.role}</Badge>
                {!user.active && <Badge tone="danger">Conta inativa</Badge>}
              </div>

              <p className="mt-1 font-mono text-sm text-ink-dim">
                @{user.username} · {user.email}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-muted">
                {user.course && <span>{user.course}</span>}
                {user.period && <span>{user.period}</span>}
                {user.phone && <span>{user.phone}</span>}
                {user.availability && <span>Disponível: {user.availability}</span>}
                {user.cohort && <span>Turma {user.cohort.name}</span>}
                {user.teamMembership && (
                  <TeamChip
                    name={user.teamMembership.team.name}
                    color={user.teamMembership.team.color}
                  />
                )}
              </div>

              {interests.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {interests.map((interest) => (
                    <Badge key={interest} tone="neutral">
                      {interest}
                    </Badge>
                  ))}
                </div>
              )}

              {user.priorExperience && (
                <div className="mt-3 rounded-lg border border-line bg-void p-3">
                  <p className="label-tech">Experiência prévia declarada</p>
                  <p className="mt-1 text-sm text-ink-muted">{user.priorExperience}</p>
                </div>
              )}

              <p className="mt-3 text-xs text-ink-dim">
                Inscrito em {formatDate(user.createdAt)}
                {user.lastLoginAt && ` · último acesso ${formatRelative(user.lastLoginAt)}`}
              </p>
            </div>

            {canManage && (
              <ParticipantFormModal
                participant={values}
                cohorts={cohorts}
                trigger={
                  <Button size="sm" variant="secondary">
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                }
              />
            )}
          </div>
        </CardBody>
      </Card>

      {/* --------------------------------------------------------- indicadores */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Progresso"
          value={`${progress.percent}%`}
          hint={`${progress.modulesCompleted}/${progress.modulesTotal} módulos`}
          icon={<Layers className="h-4 w-4" />}
          tone="gold"
        />
        <StatCard
          label="XP"
          value={user.xp}
          hint={`Nível ${level.level} — ${level.name}`}
          icon={<Zap className="h-4 w-4" />}
          tone="gold"
        />
        <StatCard
          label="Desafios aprovados"
          value={approved}
          hint={`${submissions.length} entrega(s)`}
          icon={<Flag className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          label="Frequência"
          value={`${attendance.rate}%`}
          hint={`${attendance.present + attendance.late} de ${attendance.total} encontros · ${questions.solved}/${questions.total} questões`}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone={attendance.rate >= 75 ? "success" : attendance.total > 0 ? "warning" : "default"}
        />
      </section>

      {/* ------------------------------------------------------------- inscrição */}
      <section>
        <SectionHeader
          label={
            application
              ? application.status === "SUBMITTED"
                ? `Enviada em ${formatDate(application.submittedAt)}`
                : "Rascunho — ainda não enviada"
              : "Pendente"
          }
          title="Inscrição no processo seletivo"
          className="mb-3"
        />

        {application ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardBody className="space-y-4">
                <div>
                  <p className="label-tech mb-2">Conhecimento declarado</p>
                  {[
                    { label: "Programação", value: application.programmingLevel },
                    { label: "Eletrônica", value: application.electronicsLevel },
                    { label: "Robótica", value: application.roboticsLevel },
                  ].map((skill) => (
                    <div key={skill.label} className="mb-2">
                      <div className="mb-1 flex items-baseline justify-between text-sm">
                        <span className="text-ink-muted">{skill.label}</span>
                        <span className="font-mono text-xs text-gold-400">{skill.value}/5</span>
                      </div>
                      <ProgressBar value={(skill.value / 5) * 100} size="sm" />
                    </div>
                  ))}
                </div>

                <div className="border-t border-line pt-3">
                  <p className="label-tech mb-1.5">Disponibilidade</p>
                  <p className="text-sm text-ink">
                    {application.preferredShift} · {application.weeklyHours}h por semana
                  </p>
                  {application.availableDaysList.length > 0 && (
                    <p className="mt-1 text-xs text-ink-dim">
                      {application.availableDaysList.join(", ")}
                    </p>
                  )}
                  {application.scheduleNotes && (
                    <p className="mt-1.5 text-sm text-ink-muted">{application.scheduleNotes}</p>
                  )}
                </div>

                {(application.knownLanguagesList.length > 0 ||
                  application.knownToolsList.length > 0) && (
                  <div className="border-t border-line pt-3">
                    <p className="label-tech mb-1.5">Já teve contato com</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[...application.knownLanguagesList, ...application.knownToolsList].map(
                        (item) => (
                          <Badge key={item} tone="neutral">
                            {item}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardBody className="space-y-4">
                <div>
                  <p className="label-tech mb-1.5">Por que quer entrar na LARP</p>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-ink">
                    {application.motivation}
                  </p>
                </div>

                {application.expectations && (
                  <div className="border-t border-line pt-3">
                    <p className="label-tech mb-1.5">Expectativas</p>
                    <p className="text-sm whitespace-pre-line text-ink-muted">
                      {application.expectations}
                    </p>
                  </div>
                )}

                {application.previousExperience && (
                  <div className="border-t border-line pt-3">
                    <p className="label-tech mb-1.5">Experiência prévia</p>
                    <p className="text-sm whitespace-pre-line text-ink-muted">
                      {application.previousExperience}
                    </p>
                  </div>
                )}

                {application.hasCompeted && (
                  <Badge tone="gold">Já participou de competição</Badge>
                )}
              </CardBody>
            </Card>
          </div>
        ) : (
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="Inscrição não preenchida"
            description="O participante criou a conta mas ainda não enviou o formulário do processo seletivo."
          />
        )}
      </section>

      {/* ------------------------------------------------------------ avaliação */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <SectionHeader
            label={`${evaluations.length} avaliação(ões)`}
            title="Avaliação do candidato"
            className="mb-3"
          />

          <Card>
            <CardBody className="space-y-3">
              {averages.some((entry) => entry.count > 0) ? (
                averages.map((entry) => (
                  <div key={entry.criterionId}>
                    <div className="mb-1 flex items-baseline justify-between text-sm">
                      <span className="text-ink-muted">{entry.label}</span>
                      <span className="font-mono text-gold-400">
                        {entry.count > 0 ? `${entry.average.toFixed(1)}/5` : "—"}
                      </span>
                    </div>
                    <ProgressBar value={(entry.average / 5) * 100} size="sm" />
                  </div>
                ))
              ) : (
                <p className="py-6 text-center text-sm text-ink-dim">
                  Nenhuma avaliação registrada ainda.
                </p>
              )}
            </CardBody>
          </Card>

          {evaluations.length > 0 && (
            <div className="mt-3 space-y-2">
              {evaluations.map((evaluation) => (
                <Card key={evaluation.id}>
                  <CardBody className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="label-tech">
                        {evaluation.evaluator.fullName} · {formatDate(evaluation.createdAt)}
                      </p>
                      {evaluation.average !== null && (
                        <Badge tone="gold">{evaluation.average.toFixed(1)}/5</Badge>
                      )}
                    </div>
                    {evaluation.note && (
                      <p className="mt-1.5 text-sm text-ink-muted">{evaluation.note}</p>
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>

        {canEvaluate && (
          <div>
            <SectionHeader label="Nova avaliação" title="Registrar avaliação" className="mb-3" />
            <EvaluationForm
              userId={user.id}
              criteria={criteria.map((criterion) => ({
                id: criterion.id,
                label: criterion.label,
                description: criterion.description,
              }))}
            />
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------ entregas */}
      <section>
        <SectionHeader label={`${submissions.length} registros`} title="Entregas" className="mb-3" />

        {submissions.length > 0 ? (
          <div className="space-y-2">
            {submissions.map((submission) => {
              const status = submission.status as SubmissionStatus;

              return (
                <Link key={submission.id} href={`/admin/entregas/${submission.id}`}>
                  <Card interactive>
                    <CardBody className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {submission.challenge.title}
                        </p>
                        <p className="text-xs text-ink-dim">
                          {submission.challenge.scope === "TEAM" ? "Equipe" : "Individual"}
                          {submission.submittedAt &&
                            ` · enviado ${formatRelative(submission.submittedAt)}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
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
          <EmptyState title="Nenhuma entrega registrada" />
        )}
      </section>

      {/* ---------------------------------------------------- XP e observações */}
      {(canAdjustXp || canManage) && (
        <section className="grid gap-4 lg:grid-cols-2">
          {canAdjustXp && (
            <div>
              <SectionHeader label="Gamificação" title="Ajustar XP" className="mb-3" />
              <Card>
                <CardBody>
                  <XpAdjustForm userId={user.id} />
                </CardBody>
              </Card>
            </div>
          )}

          {canManage && (
            <div>
              <SectionHeader
                label={`${notes.length} observação(ões)`}
                title="Observações internas"
                className="mb-3"
              />
              <Card>
                <CardBody className="space-y-4">
                  <NoteForm userId={user.id} />

                  {notes.length > 0 && (
                    <ol className="divide-y divide-line/60 border-t border-line pt-2">
                      {notes.map((note) => (
                        <li key={note.id} className="py-2.5">
                          <p className="text-sm text-ink-muted">{note.body}</p>
                          <p className="mt-1 text-xs text-ink-dim">
                            {note.author.fullName} · {formatDateTime(note.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </CardBody>
              </Card>
            </div>
          )}
        </section>
      )}

      {/* --------------------------------------------------------- conquistas */}
      <section>
        <SectionHeader
          label={`${unlocked.length}/${achievements.length}`}
          title="Conquistas"
          className="mb-3"
        />

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((achievement) => (
            <Card key={achievement.id} accent={achievement.isUnlocked}>
              <CardBody className="flex items-center gap-3 py-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    achievement.isUnlocked
                      ? "border-gold-500/30 bg-gold-500/10 text-gold-400"
                      : "border-line bg-overlay text-ink-dim"
                  }`}
                >
                  <Icon name={achievement.icon} className="h-4 w-4" fallback="award" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{achievement.name}</p>
                  {achievement.unlockedAt && (
                    <p className="text-xs text-ink-dim">{formatDate(achievement.unlockedAt)}</p>
                  )}
                </div>

                {canGrantAchievements && (
                  <ToggleAchievementButton
                    userId={user.id}
                    achievementId={achievement.id}
                    unlocked={achievement.isUnlocked}
                  />
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ histórico */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <SectionHeader label="Registro" title="Histórico de atividades" className="mb-3" />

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
                        <p className="text-sm text-ink">{entry.message}</p>
                        <p className="text-xs text-ink-dim">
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
          <SectionHeader label="Livro-razão" title="Movimentações de XP" className="mb-3" />

          {xpHistory.length > 0 ? (
            <Card>
              <CardBody className="py-2">
                <ol className="divide-y divide-line/60">
                  {xpHistory.map((entry) => (
                    <li key={entry.id} className="flex items-center gap-3 py-2.5">
                      <span
                        className={`font-mono text-sm tabular-nums ${
                          entry.amount >= 0 ? "text-success" : "text-danger"
                        }`}
                      >
                        {entry.amount > 0 ? "+" : ""}
                        {formatNumber(entry.amount)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink">{entry.description}</p>
                        <p className="text-xs text-ink-dim">
                          {formatDateTime(entry.createdAt)}
                          {entry.createdBy && ` · ${entry.createdBy.fullName}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          ) : (
            <EmptyState title="Nenhum XP registrado" />
          )}
        </div>
      </section>
    </div>
  );
}
