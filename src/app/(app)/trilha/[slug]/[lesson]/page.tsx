import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { LessonCompleteButton } from "@/components/content/lesson-complete";
import { MaterialList } from "@/components/content/material-list";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Markdown } from "@/components/ui/markdown";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { getTrackForUser, touchLesson } from "@/server/services/progress.service";

export async function generateMetadata({
  params,
}: PageProps<"/trilha/[slug]/[lesson]">): Promise<Metadata> {
  const { slug, lesson } = await params;

  const record = await db.lesson.findFirst({
    where: { slug: lesson, module: { slug } },
    select: { title: true },
  });

  return { title: record?.title ?? "Conteúdo" };
}

export default async function LessonPage({ params }: PageProps<"/trilha/[slug]/[lesson]">) {
  const { slug, lesson: lessonSlug } = await params;
  const user = await requireUser(`/trilha/${slug}/${lessonSlug}`);

  const lesson = await db.lesson.findFirst({
    where: { slug: lessonSlug, module: { slug } },
    include: {
      module: { select: { id: true, slug: true, code: true, title: true, published: true } },
      materials: { orderBy: { order: "asc" } },
      progress: { where: { userId: user.id } },
    },
  });

  if (!lesson || !lesson.published || !lesson.module.published) notFound();

  const track = await getTrackForUser(user.id);
  const moduleState = track.find((entry) => entry.id === lesson.module.id);

  if (!moduleState?.isUnlocked) redirect("/trilha");

  // Registra o último acesso ao abrir a leitura.
  await touchLesson(user.id, lesson.id);

  const siblings = await db.lesson.findMany({
    where: { moduleId: lesson.module.id, published: true },
    orderBy: { order: "asc" },
    select: { id: true, slug: true, title: true, order: true },
  });

  const position = siblings.findIndex((item) => item.id === lesson.id);
  const previous = position > 0 ? siblings[position - 1] : null;
  const next = position < siblings.length - 1 ? siblings[position + 1] : null;

  const progress = lesson.progress[0];
  const isCompleted = progress?.status === "COMPLETED";

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/trilha/${lesson.module.slug}`}
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="font-mono text-gold-600">{lesson.module.code}</span>
        {lesson.module.title}
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="label-tech">
            Conteúdo {position + 1} de {siblings.length}
          </span>
          {lesson.estimatedMinutes > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-ink-dim">
              <Clock className="h-3.5 w-3.5" />
              {lesson.estimatedMinutes} min de leitura
            </span>
          )}
          {isCompleted && <Badge tone="success">Concluído</Badge>}
        </div>

        <h1 className="mt-2 font-display text-3xl font-semibold text-balance">{lesson.title}</h1>

        {lesson.summary && <p className="mt-2 text-base text-ink-muted">{lesson.summary}</p>}
      </header>

      {lesson.content && (
        <Card>
          <CardBody className="sm:px-7 sm:py-6">
            <Markdown content={lesson.content} />
          </CardBody>
        </Card>
      )}

      {lesson.materials.length > 0 && (
        <section className="space-y-3">
          <h2 className="label-tech">Materiais deste conteúdo</h2>
          <MaterialList materials={lesson.materials} />
        </section>
      )}

      <Card accent>
        <CardBody className="space-y-3">
          <LessonCompleteButton
            lessonId={lesson.id}
            completed={isCompleted}
            xpReward={lesson.xpReward}
          />

          {progress?.completedAt && (
            <p className="text-xs text-ink-dim">
              Concluído em {formatDateTime(progress.completedAt)}
            </p>
          )}
          {progress?.lastAccessAt && !progress.completedAt && (
            <p className="text-xs text-ink-dim">
              Último acesso em {formatDateTime(progress.lastAccessAt)}
            </p>
          )}
        </CardBody>
      </Card>

      <nav className="flex items-center justify-between gap-3 border-t border-line pt-5">
        {previous ? (
          <Link
            href={`/trilha/${lesson.module.slug}/${previous.slug}`}
            className="group flex min-w-0 flex-1 items-center gap-2 text-sm text-ink-muted transition-colors hover:text-gold-400"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{previous.title}</span>
          </Link>
        ) : (
          <span className="flex-1" />
        )}

        {next ? (
          <Link
            href={`/trilha/${lesson.module.slug}/${next.slug}`}
            className="group flex min-w-0 flex-1 items-center justify-end gap-2 text-right text-sm text-ink-muted transition-colors hover:text-gold-400"
          >
            <span className="truncate">{next.title}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        ) : (
          <Link
            href={`/trilha/${lesson.module.slug}`}
            className="flex items-center gap-2 text-sm text-gold-400"
          >
            Voltar ao módulo
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </nav>
    </article>
  );
}
