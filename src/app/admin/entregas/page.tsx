import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/admin/filters";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, TeamChip } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUS_TONES,
  type SubmissionStatus,
} from "@/lib/domain/enums";
import { formatRelative } from "@/lib/utils";

export const metadata: Metadata = { title: "Entregas" };

export default async function AdminSubmissionsPage({ searchParams }: PageProps<"/admin/entregas">) {
  await requirePermission("challenges.review");

  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : undefined;
  const challengeId = typeof params.challengeId === "string" ? params.challengeId : undefined;
  const search = typeof params.q === "string" ? params.q : undefined;

  const [challenges, submissions] = await Promise.all([
    db.challenge.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
    db.challengeSubmission.findMany({
      where: {
        // Sem filtro explícito, a fila mostra o que precisa de ação.
        ...(status ? { status } : { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } }),
        ...(challengeId ? { challengeId } : {}),
        ...(search
          ? {
              OR: [
                { user: { fullName: { contains: search, mode: "insensitive" } } },
                { team: { name: { contains: search, mode: "insensitive" } } },
                { challenge: { title: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: [{ submittedAt: "asc" }, { updatedAt: "desc" }],
      include: {
        challenge: { select: { title: true, scope: true, xpReward: true } },
        user: { select: { id: true, fullName: true, avatarUrl: true } },
        team: { select: { name: true, color: true } },
        _count: { select: { attachments: true } },
      },
    }),
  ]);

  return (
    <div>
      <SectionHeader
        label={`${submissions.length} entregas`}
        title="Fila de avaliação"
        description="Entregas enviadas pelos participantes aguardando retorno."
      />

      <FilterBar
        searchPlaceholder="Buscar por participante, equipe ou desafio…"
        filters={[
          {
            name: "status",
            label: "Pendentes",
            options: (Object.keys(SUBMISSION_STATUS_LABELS) as SubmissionStatus[]).map((key) => ({
              value: key,
              label: SUBMISSION_STATUS_LABELS[key],
            })),
          },
          {
            name: "challengeId",
            label: "Todos os desafios",
            options: challenges.map((challenge) => ({
              value: challenge.id,
              label: challenge.title,
            })),
          },
        ]}
      />

      {submissions.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="Nenhuma entrega na fila"
          description="Quando os participantes enviarem, as entregas aparecem aqui."
        />
      ) : (
        <div className="space-y-2.5">
          {submissions.map((submission) => {
            const submissionStatus = submission.status as SubmissionStatus;

            return (
              <Link key={submission.id} href={`/admin/entregas/${submission.id}`}>
                <Card interactive>
                  <CardBody className="flex flex-wrap items-center gap-4 py-4">
                    <Avatar
                      name={submission.user.fullName}
                      src={submission.user.avatarUrl}
                      size="md"
                      color={submission.team?.color}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{submission.challenge.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-dim">
                        {submission.team ? (
                          <TeamChip name={submission.team.name} color={submission.team.color} />
                        ) : (
                          <span>{submission.user.fullName}</span>
                        )}
                        <span>{submission._count.attachments} anexo(s)</span>
                        {submission.submittedAt && (
                          <span>Enviado {formatRelative(submission.submittedAt)}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone="neutral">
                        {submission.challenge.scope === "TEAM" ? "Equipe" : "Individual"}
                      </Badge>
                      <Badge tone={SUBMISSION_STATUS_TONES[submissionStatus]}>
                        {SUBMISSION_STATUS_LABELS[submissionStatus]}
                      </Badge>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
