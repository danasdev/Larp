import { CalendarDays, Clock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { CheckInRunner } from "@/components/meeting/check-in-runner";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Confirmar presença" };

/**
 * Destino do QR projetado na sala.
 *
 * Abre direto do leitor de câmera do celular, então a tela é enxuta e não
 * carrega a navegação da plataforma.
 */
export default async function CheckInPage({
  params,
  searchParams,
}: PageProps<"/presenca/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const token = typeof query.t === "string" ? query.t : "";

  // Preserva o destino: quem não estiver logado volta para cá após entrar.
  await requireUser(`/presenca/${id}?t=${encodeURIComponent(token)}`);

  const meeting = await db.meeting.findUnique({
    where: { id },
    select: {
      title: true,
      description: true,
      location: true,
      startsAt: true,
      status: true,
      cohort: { select: { name: true } },
    },
  });

  if (!meeting) notFound();

  return (
    <div className="grid-blueprint flex min-h-dvh flex-col items-center justify-center bg-void px-5 py-10">
      <Logo className="mb-8" />

      <Card accent notched className="w-full max-w-sm">
        <CardBody>
          <div className="border-b border-line pb-4 text-center">
            <p className="label-tech mb-1">Encontro presencial</p>
            <h1 className="font-display text-lg font-semibold text-ink">{meeting.title}</h1>

            <div className="mt-2 flex flex-col items-center gap-1 text-xs text-ink-dim">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatDateTime(meeting.startsAt)}
              </span>
              {meeting.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {meeting.location}
                </span>
              )}
              {meeting.cohort && <span>{meeting.cohort.name}</span>}
            </div>
          </div>

          {token ? (
            <CheckInRunner meetingId={id} token={token} />
          ) : (
            <div className="space-y-4 py-6">
              <Alert tone="warning" title="Código ausente">
                Abra esta tela lendo o QR projetado na sala — o código faz parte do
                endereço e muda a cada poucos segundos.
              </Alert>
              <LinkButton href="/encontros" variant="outline" className="w-full">
                Ver meus encontros
              </LinkButton>
            </div>
          )}
        </CardBody>
      </Card>

      <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-dim">
        <CalendarDays className="h-3.5 w-3.5" />
        Liga Acadêmica de Robótica e Programação · UNDB
      </p>
    </div>
  );
}
