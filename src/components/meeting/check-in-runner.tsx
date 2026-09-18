"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { GearSpinner } from "@/components/brand/logo";
import { Button, LinkButton } from "@/components/ui/button";
import { checkInAction } from "@/server/actions/meeting.actions";
import type { FormState } from "@/lib/form-state";

/**
 * Confirma a presença assim que a página abre.
 *
 * A pessoa chega do leitor de QR do celular: pedir mais um toque só atrasaria,
 * e o token vive poucos segundos. Se falhar, o botão de tentar de novo aparece.
 */
export function CheckInRunner({ meetingId, token }: { meetingId: string; token: string }) {
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [pending, startTransition] = useTransition();
  const started = useRef(false);

  const run = () => {
    startTransition(async () => {
      setState(await checkInAction(meetingId, token));
    });
  };

  useEffect(() => {
    // Em desenvolvimento o React monta duas vezes; a trava evita a chamada dupla.
    if (started.current) return;
    started.current = true;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (pending || state.status === "idle") {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <GearSpinner className="h-10 w-10" />
        <p className="label-tech">Confirmando presença…</p>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-success/40 bg-success/12 text-success">
          <CircleCheck className="h-8 w-8" />
        </span>

        <div>
          <p className="font-display text-xl font-semibold text-ink">Presença confirmada</p>
          <p className="mt-1.5 text-sm text-ink-muted">{state.message}</p>
        </div>

        <LinkButton href="/encontros" className="mt-2 w-full">
          Ver meus encontros
        </LinkButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-danger/40 bg-danger/12 text-danger">
        <CircleAlert className="h-8 w-8" />
      </span>

      <div>
        <p className="font-display text-xl font-semibold text-ink">Não deu para confirmar</p>
        <p className="mt-1.5 text-sm text-ink-muted">{state.message}</p>
      </div>

      <div className="mt-2 flex w-full flex-col gap-2">
        <Button type="button" onClick={run} disabled={pending}>
          Tentar novamente
        </Button>
        <LinkButton href="/encontros" variant="outline">
          Ver meus encontros
        </LinkButton>
      </div>
    </div>
  );
}
