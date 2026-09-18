"use client";

import Link from "next/link";
import { useActionState } from "react";

import { LinkButton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { resetPasswordAction } from "@/server/actions/auth.actions";
import { IDLE } from "@/lib/form-state";

export function ResetPasswordForm({ token, userId }: { token: string; userId: string }) {
  const [state, formAction] = useActionState(resetPasswordAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const done = state.status === "success";

  return (
    <Card>
      <CardBody>
        {done ? (
          <div className="space-y-4">
            <FormFeedback state={state} />
            <LinkButton href="/login" className="w-full">
              Ir para o login
            </LinkButton>
          </div>
        ) : (
          <form action={formAction} className="space-y-4" noValidate>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="user" value={userId} />

            <FormFeedback state={state} />

            <Field
              label="Nova senha"
              htmlFor="password"
              error={fieldErrors?.password}
              hint="Mínimo de 8 caracteres."
              required
            >
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
              />
            </Field>

            <Field
              label="Confirmar nova senha"
              htmlFor="confirmPassword"
              error={fieldErrors?.confirmPassword}
              required
            >
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
              />
            </Field>

            <SubmitButton className="w-full" pendingLabel="Salvando…">
              Redefinir senha
            </SubmitButton>

            <p className="text-center text-xs text-ink-dim">
              <Link href="/recuperar-senha" className="hover:text-gold-400">
                Solicitar um novo link
              </Link>
            </p>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
