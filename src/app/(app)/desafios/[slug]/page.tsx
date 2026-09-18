import {
  ArrowLeft,
  ClipboardList,
  ListChecks,
  MessageSquare,
  Package,
  Target,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SubmissionForm } from "@/components/content/submission-form";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { Markdown } from "@/components/ui/markdown";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  CHALLENGE_AVAILABLE_LABEL,
  DIFFICULTY_LABELS,
  DIFFICULTY_TONES,
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  type Difficulty,
  type SubmissionStatus,
} from "@/lib/domain/enums";
import { describeDeadline, formatDateTime } from "@/lib/utils";
import { getChallengeDetail } from "@/server/services/challenge.service";

export async function generateMetadata({
  params,
}: PageProps<"/desafios/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const challenge = await db.challenge.findUnique({ where: { slug }, select: { title: true } });

  return { title: challenge?.title ?? "Desafio" };
}

export default async function ChallengePage({ params }: PageProps<"/desafios/[slug]">) {
  const { slug } = await params;
  const user = await requireUser(`/desafios/${slug}`);

  const detail = await getChallengeDetail(user.id, slug);
  if (!detail) notFound();

  const { challenge, submission, teamId } = detail;
  const status = submission?.status as SubmissionStatus | undefined;
  const deadline = describeDeadline(challenge.dueAt);
  const isTeamChallenge = challenge.scope === "TEAM";
  const blockedForTeam = isTeamChallenge && !teamId;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/desafios"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Desafios
      </Link>

      <Card accent notched>
        <CardBody>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={status ? SUBMISSION_STATUS_TONES[status] : "info"} size="md">
              {status ? SUBMISSION_STATUS_LABELS[status] : CHALLENGE_AVAILABLE_LABEL}
            </Badge>
            <Badge tone="neutral">{isTeamChallenge ? "Desafio de equipe" : "Individual"}</Badge>
            <Badge tone={DIFFICULTY_TONES[challenge.difficulty as Difficulty] ?? "neutral"}>
              {DIFFICULTY_LABELS[challenge.difficulty as Difficulty]}
            </Badge>
            <Badge tone="gold">+{challenge.xpReward} XP</Badge>
          </div>

          <h1 className="mt-3 font-display text-2xl font-semibold text-balance sm:text-3xl">
            {challenge.title}
          </h1>

          {challenge.module && (
            <Link
              href={`/trilha/${challenge.module.slug}`}
              className="label-tech mt-2 inline-block transition-colors hover:text-gold-400"
            >
              {challenge.module.code} · {challenge.module.title}
            </Link>
          )}

          <p
            className={`mt-3 text-sm ${
              deadline.tone === "danger"
                ? "text-danger"
                : deadline.tone === "warning"
                  ? "text-warning"
                  : "text-ink-dim"
            }`}
          >
            {deadline.label}
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-5">
          <section>
            <p className="label-tech mb-2">O desafio</p>
            <Markdown content={challenge.description} />
          </section>

          {challenge.objective && (
            <section className="flex gap-2.5 rounded-lg border border-line bg-void p-3.5">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
              <div>
                <p className="label-tech">Objetivo</p>
                <p className="mt-1 text-sm text-ink-muted">{challenge.objective}</p>
              </div>
            </section>
          )}

          {challenge.materialsNeeded && (
            <section className="flex gap-2.5 rounded-lg border border-line bg-void p-3.5">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
              <div>
                <p className="label-tech">Materiais necessários</p>
                <p className="mt-1 text-sm whitespace-pre-line text-ink-muted">
                  {challenge.materialsNeeded}
                </p>
              </div>
            </section>
          )}

          {challenge.instructions && (
            <section>
              <p className="label-tech mb-2 flex items-center gap-1.5">
                <ClipboardList className="h-3.5 w-3.5" />
                Instruções
              </p>
              <Markdown content={challenge.instructions} />
            </section>
          )}

          {challenge.criteria.length > 0 && (
            <section>
              <p className="label-tech mb-2 flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5" />
                Critérios de avaliação
              </p>
              <ul className="space-y-1.5">
                {challenge.criteria.map((criterion) => (
                  <li
                    key={criterion.id}
                    className="flex items-start gap-2 rounded-lg border border-line bg-void px-3 py-2 text-sm text-ink-muted"
                  >
                    <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-600" />
                    <span>
                      {criterion.label}
                      {criterion.description && (
                        <span className="block text-xs text-ink-dim">{criterion.description}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </CardBody>
      </Card>

      {/* --------------------------------------------------- retorno da avaliação */}
      {submission?.feedback && (
        <Card className="border-info/30">
          <CardBody>
            <p className="label-tech mb-2 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Retorno da avaliação
              {submission.reviewer && ` · ${submission.reviewer.fullName}`}
            </p>
            <p className="text-sm leading-relaxed whitespace-pre-line text-ink">
              {submission.feedback}
            </p>
            {submission.reviewedAt && (
              <p className="mt-2 text-xs text-ink-dim">
                Avaliado em {formatDateTime(submission.reviewedAt)}
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {/* --------------------------------------------------------------- entrega */}
      <section>
        <SectionHeader
          label={submission ? `Atualizada ${formatDateTime(submission.updatedAt)}` : "Sua vez"}
          title="Minha entrega"
        />

        {blockedForTeam ? (
          <Alert tone="warning" title="Você ainda não está em uma equipe">
            <p className="mb-3">
              Este desafio é resolvido em equipe. Use o PIN entregue pela organização para
              entrar na sua.
            </p>
            <LinkButton href="/equipe" size="sm">
              Entrar em uma equipe
            </LinkButton>
          </Alert>
        ) : (
          <SubmissionForm
            challengeId={challenge.id}
            description={submission?.description ?? ""}
            attachments={submission?.attachments ?? []}
            readOnly={status === "APPROVED" && !challenge.allowResubmission}
            isTeam={isTeamChallenge}
          />
        )}
      </section>
    </div>
  );
}
