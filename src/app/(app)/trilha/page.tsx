import { BookOpen, CircleHelp, Flag, Layers, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { MODULE_STATUS_LABELS, MODULE_STATUS_TONES } from "@/lib/domain/enums";
import { cn } from "@/lib/utils";
import { getBootcampProgress, getTrackForUser } from "@/server/services/progress.service";

export const metadata: Metadata = { title: "Trilha" };

export default async function TrackPage() {
  const user = await requireUser("/trilha");
  const [track, progress] = await Promise.all([
    getTrackForUser(user.id),
    getBootcampProgress(user.id),
  ]);

  if (track.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="h-5 w-5" />}
        title="A trilha ainda não foi publicada"
        description="Assim que a organização publicar os módulos, eles aparecem aqui."
      />
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        label="Bootcamp"
        title="Trilha de aprendizado"
        description="Cada módulo libera o próximo. Avance no seu ritmo — o que conta é a evolução."
      />

      <Card accent>
        <CardBody className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="label-tech">Progresso geral</span>
              <span className="font-mono text-sm text-gold-400 tabular-nums">
                {progress.percent}%
              </span>
            </div>
            <ProgressBar value={progress.percent} className="mt-2" segmented />
          </div>
          <p className="text-sm text-ink-muted">
            <span className="font-display text-lg font-semibold text-ink">
              {progress.modulesCompleted}
            </span>{" "}
            de {progress.modulesTotal} módulos concluídos
          </p>
        </CardBody>
      </Card>

      {/* Trilha vertical: linha conectando os módulos */}
      <ol className="relative space-y-3 pl-7 sm:pl-9">
        <span
          aria-hidden
          className="absolute top-3 bottom-3 left-[0.6875rem] w-px bg-line sm:left-[0.9375rem]"
        />

        {track.map((module) => {
          const locked = module.status === "LOCKED";
          const done = module.status === "COMPLETED";
          const totalItems =
            module.totals.lessons + module.totals.questions + module.totals.challenges;

          const content = (
            <Card
              accent={module.status === "IN_PROGRESS"}
              interactive={!locked}
              className={cn("transition-all", locked && "opacity-60")}
            >
              <CardBody>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-gold-600">{module.code}</span>
                      <Badge tone={MODULE_STATUS_TONES[module.status]}>
                        {MODULE_STATUS_LABELS[module.status]}
                      </Badge>
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-semibold text-ink">
                      {module.title}
                    </h3>

                    {module.summary && (
                      <p className="mt-1 max-w-2xl text-sm text-ink-muted">{module.summary}</p>
                    )}
                  </div>

                  {module.xpReward > 0 && !done && (
                    <Badge tone="gold">+{module.xpReward} XP</Badge>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-dim">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" />
                    {module.done.lessons}/{module.totals.lessons} conteúdos
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CircleHelp className="h-3.5 w-3.5" />
                    {module.done.questions}/{module.totals.questions} questões
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5" />
                    {module.done.challenges}/{module.totals.challenges} desafios
                  </span>
                </div>

                {totalItems > 0 && (
                  <ProgressBar
                    value={module.progressPercent}
                    size="sm"
                    tone={done ? "success" : "gold"}
                    className="mt-3"
                  />
                )}

                {locked && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-dim">
                    <Lock className="h-3.5 w-3.5" />
                    Conclua o módulo anterior para liberar.
                  </p>
                )}
              </CardBody>
            </Card>
          );

          return (
            <li key={module.id} className="relative">
              <span
                aria-hidden
                className={cn(
                  "absolute top-5 -left-7 flex h-6 w-6 items-center justify-center rounded-full border sm:-left-9",
                  done
                    ? "border-success/40 bg-success/15 text-success"
                    : module.status === "IN_PROGRESS"
                      ? "border-gold-500/50 bg-gold-500/15 text-gold-400"
                      : "border-line bg-surface text-ink-dim",
                )}
              >
                {locked ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <Icon name={module.icon} className="h-3.5 w-3.5" />
                )}
              </span>

              {locked ? (
                <div aria-disabled>{content}</div>
              ) : (
                <Link href={`/trilha/${module.slug}`} className="block">
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
