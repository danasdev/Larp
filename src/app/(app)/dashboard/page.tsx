import {
  Award,
  ArrowRight,
  CalendarCheck,
  Flag,
  Layers,
  Megaphone,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { AvatarGroup, StatCard } from "@/components/ui/data";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import {
  ANNOUNCEMENT_PRIORITY_TONES,
  MODULE_STATUS_LABELS,
  MODULE_STATUS_TONES,
  type AnnouncementPriority,
} from "@/lib/domain/enums";
import { db } from "@/lib/db";
import { describeDeadline, firstName, formatDateTime, formatNumber, greeting } from "@/lib/utils";
import { getAchievementsForUser } from "@/server/services/achievement.service";
import { getAnnouncementsForUser } from "@/server/services/announcement.service";
import { getApplication } from "@/server/services/application.service";
import { getChallengesForUser } from "@/server/services/challenge.service";
import { getLevelInfo } from "@/server/services/level.service";
import { getAttendanceSummary, getMeetingsForUser } from "@/server/services/meeting.service";
import { getBootcampProgress } from "@/server/services/progress.service";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");

  const [
    progress,
    level,
    challenges,
    achievements,
    announcements,
    membership,
    application,
    meetings,
    attendance,
  ] = await Promise.all([
    getBootcampProgress(user.id),
    getLevelInfo(user.xp),
    getChallengesForUser(user.id),
    getAchievementsForUser(user.id),
    getAnnouncementsForUser(user.id, { limit: 3 }),
    db.teamMember.findUnique({
      where: { userId: user.id },
      include: {
        team: {
          include: {
            members: {
              include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
            },
          },
        },
      },
    }),
    getApplication(user.id),
    getMeetingsForUser(user.id),
    getAttendanceSummary(user.id),
  ]);

  const nextMeeting = meetings.upcoming[0] ?? null;
  const openCheckIn = meetings.upcoming.find(
    (meeting) => meeting.status === "OPEN" && !meeting.myAttendance,
  );

  const unlockedAchievements = achievements.filter((achievement) => achievement.isUnlocked);
  const approvedChallenges = challenges.filter(
    (challenge) => challenge.submission?.status === "APPROVED",
  );

  // Próxima atividade: desafio em aberto com prazo mais próximo; senão, o módulo atual.
  const nextChallenge = challenges
    .filter((challenge) => !challenge.submission || challenge.submission.status === "DRAFT")
    .sort((a, b) => (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity))[0];

  const current = progress.currentModule;

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------------ saudação */}
      <section className="animate-rise">
        <p className="label-tech mb-1.5">
          {progress.modulesTotal > 0
            ? `Módulo ${Math.min(progress.modulesCompleted + 1, progress.modulesTotal)} de ${progress.modulesTotal}`
            : "Bootcamp LARP"}
        </p>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">
          {greeting()}, {firstName(user.fullName)}.
        </h1>
      </section>

      {/* ------------------------------------------------- pendências e sala */}
      {openCheckIn && (
        <Alert tone="success" title="Check-in aberto agora">
          <p className="mb-3">
            {openCheckIn.title} — aponte a câmera do celular para o QR na tela da sala.
          </p>
          <LinkButton href="/encontros" size="sm">
            Ver encontro
          </LinkButton>
        </Alert>
      )}

      {application?.status !== "SUBMITTED" && (
        <Alert tone="warning" title="Sua inscrição ainda não foi enviada">
          <p className="mb-3">
            O formulário do processo seletivo é o que a organização usa para montar turmas
            e equipes. Leva uns 10 minutos.
          </p>
          <LinkButton href="/inscricao" size="sm">
            {application ? "Continuar inscrição" : "Preencher inscrição"}
          </LinkButton>
        </Alert>
      )}

      {/* -------------------------------------------------- progresso + nível */}
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card accent notched className="animate-rise">
          <CardBody className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ProgressRing value={progress.percent} size={104}>
              <span className="font-display text-xl font-bold tabular-nums text-gold-300">
                {progress.percent}%
              </span>
              <span className="label-tech text-[0.5625rem]">trilha</span>
            </ProgressRing>

            <div className="min-w-0 flex-1">
              <p className="label-tech mb-1">Progresso do bootcamp</p>

              {current ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-semibold">
                      <span className="font-mono text-gold-600">{current.code}</span>{" "}
                      {current.title}
                    </h2>
                    <Badge tone={MODULE_STATUS_TONES[current.status]}>
                      {MODULE_STATUS_LABELS[current.status]}
                    </Badge>
                  </div>

                  <ProgressBar value={current.progressPercent} className="mt-3" segmented />

                  <p className="mt-2 text-sm text-ink-muted">
                    {current.done.lessons + current.done.questions + current.done.challenges} de{" "}
                    {current.totals.lessons + current.totals.questions + current.totals.challenges}{" "}
                    itens deste módulo concluídos.
                  </p>

                  <LinkButton href={`/trilha/${current.slug}`} size="sm" className="mt-4">
                    Continuar módulo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </LinkButton>
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  A trilha ainda não foi publicada. Fique de olho nos avisos.
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card className="animate-rise">
          <CardBody>
            <p className="label-tech mb-3">Minha evolução</p>

            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-gold-400 tabular-nums">
                {formatNumber(user.xp)}
              </span>
              <span className="text-sm text-ink-muted">XP</span>
            </div>

            <p className="mt-1 text-sm text-ink">
              Nível {level.level} — <span className="text-gold-300">{level.name}</span>
            </p>

            <ProgressBar value={level.progressPercent} className="mt-3" />

            <p className="mt-2 text-xs text-ink-dim">
              {level.isMaxLevel
                ? "Você alcançou o nível máximo da trilha."
                : `${formatNumber(level.xpIntoLevel)} / ${formatNumber(level.xpForNextLevel!)} XP para ${level.nextLevelName}`}
            </p>
          </CardBody>
        </Card>
      </section>

      {/* --------------------------------------------------------- indicadores */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Módulos concluídos"
          value={`${progress.modulesCompleted}/${progress.modulesTotal}`}
          icon={<Layers className="h-4 w-4" />}
        />
        <StatCard
          label="Desafios concluídos"
          value={approvedChallenges.length}
          icon={<Flag className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          label="Conquistas"
          value={`${unlockedAchievements.length}/${achievements.length}`}
          icon={<Award className="h-4 w-4" />}
          tone="gold"
        />
        <StatCard
          label="Frequência"
          value={attendance.total > 0 ? `${attendance.rate}%` : "—"}
          hint={
            attendance.total > 0
              ? `${attendance.present + attendance.late} de ${attendance.total} encontros`
              : "Nenhum encontro ainda"
          }
          icon={<CalendarCheck className="h-4 w-4" />}
          tone="gold"
        />
      </section>

      {/* ---------------------------------------------------- próximo encontro */}
      {nextMeeting && (
        <section>
          <SectionHeader label="Presencial" title="Próximo encontro" className="mb-3" />

          <Link href="/encontros" className="block">
            <Card interactive accent={nextMeeting.status === "OPEN"}>
              <CardBody className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={nextMeeting.status === "OPEN" ? "success" : "info"}
                    >
                      {nextMeeting.status === "OPEN" ? "Check-in aberto" : "Agendado"}
                    </Badge>
                    {nextMeeting.myAttendance && <Badge tone="success">Presença confirmada</Badge>}
                  </div>

                  <h3 className="mt-1.5 font-display font-semibold text-ink">
                    {nextMeeting.title}
                  </h3>

                  <p className="mt-1 text-sm text-ink-muted">
                    {formatDateTime(nextMeeting.startsAt)}
                    {nextMeeting.location && ` · ${nextMeeting.location}`}
                  </p>
                </div>

                <CalendarCheck className="h-5 w-5 shrink-0 text-gold-500" />
              </CardBody>
            </Card>
          </Link>
        </section>
      )}

      {/* --------------------------------------------- próxima atividade + equipe */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <SectionHeader label="A seguir" title="Próxima atividade" />

          {nextChallenge ? (
            <Card interactive>
              <CardBody>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="label-tech mb-1">Desafio</p>
                    <h3 className="font-display font-semibold text-ink">{nextChallenge.title}</h3>
                  </div>
                  <Badge tone="gold">+{nextChallenge.xpReward} XP</Badge>
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-ink-muted">
                  {nextChallenge.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span
                    className={`text-xs ${
                      describeDeadline(nextChallenge.dueAt).tone === "danger"
                        ? "text-danger"
                        : describeDeadline(nextChallenge.dueAt).tone === "warning"
                          ? "text-warning"
                          : "text-ink-dim"
                    }`}
                  >
                    {describeDeadline(nextChallenge.dueAt).label}
                  </span>
                  <LinkButton href={`/desafios/${nextChallenge.slug}`} size="sm" variant="outline">
                    Abrir desafio
                  </LinkButton>
                </div>
              </CardBody>
            </Card>
          ) : current ? (
            <Card interactive>
              <CardBody>
                <p className="label-tech mb-1">Módulo</p>
                <h3 className="font-display font-semibold">{current.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">
                  {current.summary ?? "Continue de onde você parou na trilha."}
                </p>
                <LinkButton
                  href={`/trilha/${current.slug}`}
                  size="sm"
                  variant="outline"
                  className="mt-4"
                >
                  Continuar
                </LinkButton>
              </CardBody>
            </Card>
          ) : (
            <EmptyState
              icon={<Flag className="h-5 w-5" />}
              title="Nada pendente por enquanto"
              description="Assim que a organização publicar novos desafios, eles aparecem aqui."
            />
          )}
        </div>

        <div>
          <SectionHeader label="Minha equipe" title="Equipe" />

          {membership ? (
            <Card interactive>
              <CardBody>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="h-9 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: membership.team.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="label-tech">Equipe {membership.team.code}</p>
                    <h3 className="truncate font-display font-semibold">{membership.team.name}</h3>
                  </div>
                  <AvatarGroup
                    people={membership.team.members.map((member) => member.user)}
                    max={4}
                  />
                </div>

                <LinkButton href="/equipe" size="sm" variant="outline" className="mt-4">
                  Ver área da equipe
                </LinkButton>
              </CardBody>
            </Card>
          ) : (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Você ainda não está em uma equipe"
              description="A organização vai entregar um PIN. Use-o para entrar na sua equipe."
              action={
                <LinkButton href="/equipe" size="sm">
                  Entrar em uma equipe
                </LinkButton>
              }
            />
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------- avisos */}
      <section>
        <SectionHeader
          label="Comunicação"
          title="Avisos da LARP"
          action={
            <Link href="/avisos" className="text-sm text-gold-400 hover:text-gold-300">
              Ver todos
            </Link>
          }
        />

        {announcements.length > 0 ? (
          <div className="space-y-3">
            {announcements.map((announcement) => (
              <Card key={announcement.id}>
                <CardBody className="py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        ANNOUNCEMENT_PRIORITY_TONES[announcement.priority as AnnouncementPriority]
                      }
                    >
                      {announcement.priority === "URGENT"
                        ? "Urgente"
                        : announcement.priority === "IMPORTANT"
                          ? "Importante"
                          : "Aviso"}
                    </Badge>
                    <h3 className="font-medium text-ink">{announcement.title}</h3>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{announcement.body}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Megaphone className="h-5 w-5" />}
            title="Nenhum aviso publicado"
            description="Comunicados da organização aparecem aqui."
          />
        )}
      </section>

      {/* --------------------------------------------------------- conquistas */}
      {unlockedAchievements.length > 0 && (
        <section>
          <SectionHeader
            label="Reconhecimento"
            title="Conquistas recentes"
            action={
              <Link href="/conquistas" className="text-sm text-gold-400 hover:text-gold-300">
                Ver todas
              </Link>
            }
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {unlockedAchievements.slice(0, 4).map((achievement) => (
              <Card key={achievement.id} accent>
                <CardBody className="text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-400">
                    <Icon name={achievement.icon} className="h-5 w-5" fallback="award" />
                  </span>
                  <p className="mt-2.5 text-sm font-medium text-ink">{achievement.name}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
