import { ArrowLeft, ExternalLink, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ReviewForm } from "@/components/admin/challenge-forms";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/data";
import { Markdown } from "@/components/ui/markdown";
import { requirePermission } from "@/lib/auth/session";
import {
  ATTACHMENT_TYPE_LABELS,
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  type AttachmentType,
  type SubmissionStatus,
} from "@/lib/domain/enums";
import { formatDateTime } from "@/lib/utils";
import { getSubmissionForReview } from "@/server/services/challenge.service";

export const metadata: Metadata = { title: "Avaliar entrega" };

export default async function ReviewSubmissionPage({ params }: PageProps<"/admin/entregas/[id]">) {
  await requirePermission("challenges.review");

  const { id } = await params;
  const submission = await getSubmissionForReview(id);

  if (!submission) notFound();

  const status = submission.status as SubmissionStatus;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/admin/entregas"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Fila de avaliação
      </Link>

      {/* --------------------------------------------------------- cabeçalho */}
      <Card accent notched>
        <CardBody>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="label-tech mb-1">
                {submission.challenge.module
                  ? `${submission.challenge.module.code} · ${submission.challenge.module.title}`
                  : "Desafio"}
              </p>
              <h1 className="font-display text-xl font-semibold">{submission.challenge.title}</h1>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Badge tone={SUBMISSION_STATUS_TONES[status]} size="md">
                {SUBMISSION_STATUS_LABELS[status]}
              </Badge>
              <Badge tone="gold">+{submission.challenge.xpReward} XP</Badge>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-4">
            <Link
              href={`/admin/participantes/${submission.user.id}`}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
            >
              <Avatar
                name={submission.user.fullName}
                src={submission.user.avatarUrl}
                size="sm"
                color={submission.team?.color}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm text-ink">{submission.user.fullName}</span>
                <span className="block text-xs text-ink-dim">
                  {submission.user.course ?? `@${submission.user.username}`}
                </span>
              </span>
            </Link>

            {submission.team && (
              <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
                <Users className="h-4 w-4" style={{ color: submission.team.color }} />
                Equipe {submission.team.name}
              </span>
            )}

            {submission.submittedAt && (
              <span className="ml-auto text-xs text-ink-dim">
                Enviado em {formatDateTime(submission.submittedAt)}
              </span>
            )}
          </div>
        </CardBody>
      </Card>

      {/* ----------------------------------------------------------- entrega */}
      <section>
        <SectionHeader label="Entrega" title="O que foi construído" className="mb-3" />

        <Card>
          <CardBody className="space-y-5">
            {submission.description ? (
              <Markdown content={submission.description} />
            ) : (
              <p className="text-sm text-ink-dim">Sem descrição.</p>
            )}

            {submission.attachments.length > 0 && (
              <div className="space-y-3 border-t border-line pt-4">
                <p className="label-tech">Anexos</p>

                {submission.attachments.map((attachment) => {
                  const type = attachment.type as AttachmentType;

                  if (attachment.content) {
                    return (
                      <div key={attachment.id}>
                        <p className="mb-1.5 text-sm text-ink">
                          {attachment.title ?? ATTACHMENT_TYPE_LABELS[type]}
                        </p>
                        <pre className="overflow-x-auto rounded-lg border border-line bg-void p-3">
                          <code className="font-mono text-xs text-ink">{attachment.content}</code>
                        </pre>
                      </div>
                    );
                  }

                  if (type === "IMAGE" && attachment.url) {
                    return (
                      <div key={attachment.id}>
                        <p className="mb-1.5 text-sm text-ink">
                          {attachment.title ?? "Imagem"}
                        </p>
                        {/* Imagem enviada pelo participante via URL. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={attachment.url}
                          alt={attachment.title ?? "Anexo"}
                          className="max-h-96 rounded-lg border border-line"
                          loading="lazy"
                        />
                      </div>
                    );
                  }

                  return (
                    <a
                      key={attachment.id}
                      href={attachment.url ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg border border-line bg-void px-3 py-2.5 text-sm transition-colors hover:border-gold-500/35"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-ink">
                          {attachment.title ?? ATTACHMENT_TYPE_LABELS[type]}
                        </span>
                        <span className="block truncate text-xs text-ink-dim">
                          {attachment.url}
                        </span>
                      </span>
                      <ExternalLink className="h-4 w-4 shrink-0 text-ink-dim" />
                    </a>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </section>

      {/* ---------------------------------------------------------- avaliação */}
      <section>
        <SectionHeader
          label={
            submission.reviewedAt
              ? `Última avaliação ${formatDateTime(submission.reviewedAt)}${
                  submission.reviewer ? ` por ${submission.reviewer.fullName}` : ""
                }`
              : "Aguardando avaliação"
          }
          title="Avaliar entrega"
          className="mb-3"
        />

        <ReviewForm
          submissionId={submission.id}
          criteria={submission.challenge.criteria.map((criterion) => ({
            id: criterion.id,
            label: criterion.label,
            maxScore: criterion.maxScore,
          }))}
          defaultXp={submission.xpAwarded || submission.challenge.xpReward}
          currentScores={submission.scores.map((score) => ({
            criterionId: score.criterionId,
            score: score.score,
          }))}
          currentFeedback={submission.feedback}
        />
      </section>
    </div>
  );
}
