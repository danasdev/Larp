"use client";

import { KeyRound } from "lucide-react";
import { useActionState } from "react";

import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { joinTeamAction } from "@/server/actions/participant.actions";
import { IDLE } from "@/lib/form-state";

export function JoinTeamForm() {
  const [state, formAction] = useActionState(joinTeamAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Card accent notched className="mx-auto max-w-md">
      <CardBody>
        <div className="mb-5 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-400">
            <KeyRound className="h-5 w-5" />
          </span>
          <h2 className="font-display text-lg font-semibold">Entrar em uma equipe</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            A organização define as equipes e entrega o PIN. Informe o seu abaixo.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <FormFeedback state={state} />

          <Field label="PIN da equipe" htmlFor="pin" error={fieldErrors?.pin} required>
            <Input
              id="pin"
              name="pin"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              placeholder="000000"
              className="text-center font-mono text-2xl tracking-[0.5em]"
              required
            />
          </Field>

          <SubmitButton className="w-full" size="lg" pendingLabel="Verificando…">
            Entrar na equipe
          </SubmitButton>
        </form>

        <p className="mt-4 text-center text-xs text-ink-dim">
          Você só pode fazer parte de uma equipe por vez.
        </p>
      </CardBody>
    </Card>
  );
}
