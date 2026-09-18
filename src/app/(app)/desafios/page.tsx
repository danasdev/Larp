import { Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth/session";
import {
  CHALLENGE_AVAILABLE_LABEL,
  DIFFICULTY_LABELS,
  DIFFICULTY_TONES,
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  type Difficulty,
  type SubmissionStatus,
} from "@/lib/domain/enums";
import { describeDeadline } from "@/lib/utils";
import { getChallengesForUser } from "@/server/services/challenge.service";

export const metadata: Metadata = { title: "Desafios" };

const DEADLINE_CLASS = {
  neutral: "text-ink-dim",
  warning: "text-warning",
  danger: "text-danger",
};

export default async function ChallengesPage() {
  const user = await requireUser("/desafios");
  const challenges = await getChallengesForUser(user.id);

  const pending = challenges.filter(
    (challenge) => !challenge.submission || challenge.submission.status === "DRAFT",
  );
  const inReview = challenges.filter((challenge) =>
    ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(challenge.submission?.status ?? ""),
  );
  const done = challenges.filter((challenge) => challenge.submission?.status === "APPROVED");

  const groups = [
    { title: "Para fazer", label: `${pending.length} em aberto`, items: pending },
    { title: "Em avaliação", label: `${inReview.length} enviados`, items: inReview },
    { title: "Concluídos", label: `${done.length} aprovados`, items: done },
  ].filter((group) => group.items.length > 0);

  if (challenges.length === 0) {
    return (
      <div className="space-y-6">
        <SectionHeader label="Prática" title="Desafios" />
        <EmptyState
          icon={<Flag className="h-5 w-5" />}
          title="Nenhum desafio publicado ainda"
          description="Os desafios práticos da LARP aparecem aqui assim que forem liberados."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Prática"
        title="Desafios"
        description="Construir é o que mais importa. Registre sua entrega e receba feedback da organização."
      />

      {groups.map((group) => (
        <section key={group.title}>
          <SectionHeader label={group.label} title={group.title} className="mb-3" />

          <div className="grid gap-3 sm:grid-cols-2">
            {group.items.map((challenge) => {
              const status = challenge.submission?.status as SubmissionStatus | undefined;
              const deadline = describeDeadline(challenge.dueAt);

              return (
                <Link key={challenge.id} href={`/desafios/${challenge.slug}`} className="block">
                  <Card interactive className="h-full">
                    <CardBody className="flex h-full flex-col">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            tone={status ? SUBMISSION_STATUS_TONES[status] : "info"}
                          >
                            {status ? SUBMISSION_STATUS_LABELS[status] : CHALLENGE_AVAILABLE_LABEL}
                          </Badge>
                          <Badge tone="neutral">
                            {challenge.scope === "TEAM" ? "Equipe" : "Individual"}
                          </Badge>
                        </div>
                        <Badge
                          tone={DIFFICULTY_TONES[challenge.difficulty as Difficulty] ?? "neutral"}
                        >
                          {DIFFICULTY_LABELS[challenge.difficulty as Difficulty]}
                        </Badge>
                      </div>

                      <h3 className="mt-3 font-display font-semibold text-ink">
                        {challenge.title}
                      </h3>

                      {challenge.module && (
                        <p className="label-tech mt-1">
                          {challenge.module.code} · {challenge.module.title}
                        </p>
                      )}

                      <p className="mt-2 line-clamp-2 flex-1 text-sm text-ink-muted">
                        {challenge.description}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                        <span className={`text-xs ${DEADLINE_CLASS[deadline.tone]}`}>
                          {deadline.label}
                        </span>
                        <span className="font-mono text-xs text-gold-400">
                          +{challenge.xpReward} XP
                        </span>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
