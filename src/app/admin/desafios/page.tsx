import { Flag, Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  ChallengeFormModal,
  DeleteChallengeButton,
  type ChallengeValues,
} from "@/components/admin/challenge-forms";
import { FilterBar } from "@/components/admin/filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  CHALLENGE_SCOPE_LABELS,
  DIFFICULTY_LABELS,
  DIFFICULTY_TONES,
  type ChallengeScope,
  type Difficulty,
} from "@/lib/domain/enums";
import { describeDeadline } from "@/lib/utils";

export const metadata: Metadata = { title: "Desafios" };

export default async function AdminChallengesPage({ searchParams }: PageProps<"/admin/desafios">) {
  await requirePermission("content.manage");

  const params = await searchParams;
  const moduleId = typeof params.moduleId === "string" ? params.moduleId : undefined;
  const scope = typeof params.scope === "string" ? params.scope : undefined;
  const search = typeof params.q === "string" ? params.q : undefined;

  const [modules, challenges] = await Promise.all([
    db.module.findMany({ orderBy: { order: "asc" }, select: { id: true, code: true, title: true } }),
    db.challenge.findMany({
      where: {
        ...(moduleId ? { moduleId } : {}),
        ...(scope ? { scope } : {}),
        ...(search ? { title: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        module: { select: { code: true, title: true } },
        criteria: { orderBy: { order: "asc" } },
        _count: { select: { submissions: true } },
      },
    }),
  ]);

  const pendingByChallenge = await db.challengeSubmission.groupBy({
    by: ["challengeId"],
    where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
    _count: { _all: true },
  });

  const pendingMap = new Map(
    pendingByChallenge.map((entry) => [entry.challengeId, entry._count._all]),
  );

  const toValues = (challenge: (typeof challenges)[number]): ChallengeValues => ({
    id: challenge.id,
    moduleId: challenge.moduleId,
    title: challenge.title,
    description: challenge.description,
    objective: challenge.objective,
    instructions: challenge.instructions,
    materialsNeeded: challenge.materialsNeeded,
    scope: challenge.scope,
    difficulty: challenge.difficulty,
    xpReward: challenge.xpReward,
    dueAt: challenge.dueAt,
    published: challenge.published,
    allowResubmission: challenge.allowResubmission,
    criteria: challenge.criteria.map((criterion) => ({
      id: criterion.id,
      label: criterion.label,
    })),
  });

  return (
    <div>
      <SectionHeader
        label={`${challenges.length} desafios`}
        title="Desafios práticos"
        description="Individuais ou em equipe, com critérios de avaliação próprios."
        action={
          <ChallengeFormModal
            modules={modules}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Novo desafio
              </Button>
            }
          />
        }
      />

      <FilterBar
        searchPlaceholder="Buscar desafio…"
        filters={[
          {
            name: "moduleId",
            label: "Todos os módulos",
            options: modules.map((module) => ({
              value: module.id,
              label: `${module.code} — ${module.title}`,
            })),
          },
          {
            name: "scope",
            label: "Todos os escopos",
            options: (Object.keys(CHALLENGE_SCOPE_LABELS) as ChallengeScope[]).map((key) => ({
              value: key,
              label: CHALLENGE_SCOPE_LABELS[key],
            })),
          },
        ]}
      />

      {challenges.length === 0 ? (
        <EmptyState
          icon={<Flag className="h-5 w-5" />}
          title="Nenhum desafio encontrado"
          description="Crie o primeiro desafio prático do bootcamp."
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {challenges.map((challenge) => {
            const pending = pendingMap.get(challenge.id) ?? 0;
            const deadline = describeDeadline(challenge.dueAt);

            return (
              <Card key={challenge.id}>
                <CardBody className="flex h-full flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={challenge.published ? "success" : "muted"}>
                        {challenge.published ? "Publicado" : "Rascunho"}
                      </Badge>
                      <Badge tone="neutral">
                        {CHALLENGE_SCOPE_LABELS[challenge.scope as ChallengeScope]}
                      </Badge>
                      <Badge
                        tone={DIFFICULTY_TONES[challenge.difficulty as Difficulty] ?? "neutral"}
                      >
                        {DIFFICULTY_LABELS[challenge.difficulty as Difficulty]}
                      </Badge>
                      <Badge tone="gold">+{challenge.xpReward} XP</Badge>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <ChallengeFormModal
                        challenge={toValues(challenge)}
                        modules={modules}
                        trigger={
                          <Button variant="ghost" size="sm" title="Editar">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                      <DeleteChallengeButton challengeId={challenge.id} />
                    </div>
                  </div>

                  <h3 className="mt-3 font-display font-semibold text-ink">{challenge.title}</h3>

                  {challenge.module && (
                    <p className="label-tech mt-1">
                      {challenge.module.code} · {challenge.module.title}
                    </p>
                  )}

                  <p className="mt-2 line-clamp-2 flex-1 text-sm text-ink-muted">
                    {challenge.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                    <span className="text-ink-dim">{deadline.label}</span>

                    <span className="flex items-center gap-2">
                      <span className="text-ink-dim">
                        {challenge._count.submissions} entrega(s)
                      </span>
                      {pending > 0 && (
                        <Link href="/admin/entregas">
                          <Badge tone="warning">{pending} para avaliar</Badge>
                        </Link>
                      )}
                    </span>
                  </div>

                  {challenge.criteria.length > 0 && (
                    <p className="mt-2 text-xs text-ink-dim">
                      Critérios: {challenge.criteria.map((c) => c.label).join(" · ")}
                    </p>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
