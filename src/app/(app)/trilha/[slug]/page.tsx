import { ArrowLeft, BookOpen, CircleCheck, CircleHelp, Clock, Flag, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { MaterialList } from "@/components/content/material-list";
import { QuestionCard } from "@/components/content/question-card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_TONES,
  MODULE_STATUS_LABELS,
  MODULE_STATUS_TONES,
  type Difficulty,
} from "@/lib/domain/enums";
import { cn } from "@/lib/utils";
import { getTrackForUser } from "@/server/services/progress.service";
import { getQuestionsForUser } from "@/server/services/question.service";

export async function generateMetadata({
  params,
}: PageProps<"/trilha/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const mod = await db.module.findUnique({ where: { slug }, select: { title: true } });

  return { title: mod?.title ?? "Módulo" };
}

export default async function ModulePage({ params }: PageProps<"/trilha/[slug]">) {
  const { slug } = await params;
  const user = await requireUser(`/trilha/${slug}`);

  const mod = await db.module.findUnique({
    where: { slug },
    include: {
      lessons: {
        where: { published: true },
        orderBy: { order: "asc" },
        include: {
          progress: { where: { userId: user.id } },
          _count: { select: { materials: true } },
        },
      },
      materials: { orderBy: { order: "asc" } },
      challenges: { where: { published: true }, orderBy: { createdAt: "asc" } },
    },
  });

  if (!mod || !mod.published) notFound();

  // Autorização: o módulo precisa estar liberado para este participante.
  const track = await getTrackForUser(user.id);
  const state = track.find((entry) => entry.id === mod.id);

  if (!state?.isUnlocked) redirect("/trilha");

  const questions = await getQuestionsForUser(user.id, mod.id);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/trilha"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Trilha
        </Link>
      </div>

      {/* ------------------------------------------------------------ cabeçalho */}
      <Card accent notched>
        <CardBody>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 gap-4">
              <span
                className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-400 sm:flex"
                aria-hidden
              >
                <Icon name={mod.icon} className="h-5 w-5" />
              </span>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-gold-600">{mod.code}</span>
                  <Badge tone={MODULE_STATUS_TONES[state.status]}>
                    {MODULE_STATUS_LABELS[state.status]}
                  </Badge>
                  {mod.estimatedMinutes > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-ink-dim">
                      <Clock className="h-3.5 w-3.5" />
                      {mod.estimatedMinutes} min
                    </span>
                  )}
                </div>

                <h1 className="mt-1.5 font-display text-2xl font-semibold">{mod.title}</h1>

                {mod.summary && (
                  <p className="mt-2 max-w-2xl text-sm text-ink-muted">{mod.summary}</p>
                )}
              </div>
            </div>

            {mod.xpReward > 0 && (
              <Badge tone="gold" size="md">
                +{mod.xpReward} XP ao concluir
              </Badge>
            )}
          </div>

          {mod.objective && (
            <div className="mt-5 flex gap-2.5 rounded-lg border border-line bg-void p-3.5">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
              <div>
                <p className="label-tech">Objetivo</p>
                <p className="mt-1 text-sm text-ink-muted">{mod.objective}</p>
              </div>
            </div>
          )}

          <div className="mt-5">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="label-tech">Progresso do módulo</span>
              <span className="font-mono text-xs text-gold-400">{state.progressPercent}%</span>
            </div>
            <ProgressBar value={state.progressPercent} segmented />
          </div>
        </CardBody>
      </Card>

      {mod.description && (
        <Card>
          <CardBody>
            <p className="text-sm leading-relaxed whitespace-pre-line text-ink-muted">
              {mod.description}
            </p>
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- aulas */}
      <section>
        <SectionHeader
          label={`${state.done.lessons}/${state.totals.lessons} concluídos`}
          title="Conteúdos"
        />

        {mod.lessons.length > 0 ? (
          <ol className="space-y-2.5">
            {mod.lessons.map((lesson, index) => {
              const done = lesson.progress[0]?.status === "COMPLETED";

              return (
                <li key={lesson.id}>
                  <Link href={`/trilha/${mod.slug}/${lesson.slug}`} className="block">
                    <Card interactive className={cn(done && "border-success/25")}>
                      <CardBody className="flex items-center gap-4 py-4">
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs",
                            done
                              ? "border-success/40 bg-success/12 text-success"
                              : "border-line bg-overlay text-ink-dim",
                          )}
                        >
                          {done ? (
                            <CircleCheck className="h-4 w-4" />
                          ) : (
                            String(index + 1).padStart(2, "0")
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-ink">{lesson.title}</p>
                          {lesson.summary && (
                            <p className="mt-0.5 truncate text-sm text-ink-muted">
                              {lesson.summary}
                            </p>
                          )}
                        </div>

                        <div className="hidden shrink-0 items-center gap-3 text-xs text-ink-dim sm:flex">
                          {lesson._count.materials > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5" />
                              {lesson._count.materials}
                            </span>
                          )}
                          {lesson.estimatedMinutes > 0 && <span>{lesson.estimatedMinutes} min</span>}
                          {lesson.xpReward > 0 && !done && (
                            <Badge tone="gold">+{lesson.xpReward}</Badge>
                          )}
                        </div>
                      </CardBody>
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="Nenhum conteúdo publicado neste módulo"
          />
        )}
      </section>

      {/* --------------------------------------------------- materiais do módulo */}
      {mod.materials.length > 0 && (
        <section>
          <SectionHeader label="Apoio" title="Materiais do módulo" />
          <MaterialList materials={mod.materials} />
        </section>
      )}

      {/* ------------------------------------------------------------ questões */}
      {questions.length > 0 && (
        <section>
          <SectionHeader
            label={`${state.done.questions}/${state.totals.questions} corretas`}
            title="Questões de revisão"
            description="Errar faz parte. Cada tentativa é registrada como parte da sua evolução."
          />

          <div className="space-y-3">
            {questions.map((question, index) => (
              <QuestionCard key={question.id} question={question} index={index} />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ desafios */}
      {mod.challenges.length > 0 && (
        <section>
          <SectionHeader label="Prática" title="Desafios deste módulo" />

          <div className="grid gap-3 sm:grid-cols-2">
            {mod.challenges.map((challenge) => (
              <Card key={challenge.id} interactive>
                <CardBody>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display font-semibold text-ink">{challenge.title}</h3>
                    <Badge tone={DIFFICULTY_TONES[challenge.difficulty as Difficulty] ?? "neutral"}>
                      {DIFFICULTY_LABELS[challenge.difficulty as Difficulty]}
                    </Badge>
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-ink-muted">
                    {challenge.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs text-ink-dim">
                      <Flag className="h-3.5 w-3.5" />
                      {challenge.scope === "TEAM" ? "Em equipe" : "Individual"} · +
                      {challenge.xpReward} XP
                    </span>
                    <LinkButton href={`/desafios/${challenge.slug}`} size="sm" variant="outline">
                      Abrir
                    </LinkButton>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}

      {questions.length === 0 && mod.lessons.length === 0 && mod.challenges.length === 0 && (
        <EmptyState
          icon={<CircleHelp className="h-5 w-5" />}
          title="Este módulo ainda está sendo preparado"
          description="A organização vai publicar os conteúdos em breve."
        />
      )}
    </div>
  );
}
