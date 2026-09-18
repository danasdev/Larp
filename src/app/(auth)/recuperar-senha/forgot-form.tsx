"use client";

import { useActionState } from "react";

import { Card, CardBody } from "@/components/ui/card";
import { Alert, FormFeedback } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { forgotPasswordAction } from "@/server/actions/auth.actions";
import { IDLE } from "@/lib/form-state";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(forgotPasswordAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  // Sem serviço de e-mail configurado, o link é exibido aqui em desenvolvimento.
  const resetUrl =
    state.status === "success" && state.data && typeof state.data === "object"
      ? (state.data as { resetUrl?: string }).resetUrl
      : undefined;

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-4" noValidate>
          <FormFeedback state={state} />

          {resetUrl && (
            <Alert tone="info" title="Link de redefinição (ambiente local)">
              <p className="mb-2">
                Nenhum serviço de e-mail está configurado neste ambiente, então o link
                aparece aqui:
              </p>
              <a
                href={resetUrl}
                className="font-mono text-xs break-all text-gold-400 underline underline-offset-2"
              >
                {resetUrl}
              </a>
            </Alert>
          )}

          <Field label="E-mail" htmlFor="email" error={fieldErrors?.email} required>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>

          <SubmitButton className="w-full" pendingLabel="Enviando…">
            Enviar instruções
          </SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
