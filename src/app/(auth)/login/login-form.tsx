"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { loginAction } from "@/server/actions/auth.actions";
import { IDLE } from "@/lib/form-state";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(loginAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-4" noValidate>
          {next && <input type="hidden" name="next" value={next} />}

          <FormFeedback state={state} />

          <Field label="E-mail ou usuário" htmlFor="identifier" error={fieldErrors?.identifier} required>
            <Input
              id="identifier"
              name="identifier"
              autoComplete="username"
              placeholder="voce@undb.edu.br"
              required
            />
          </Field>

          <Field label="Senha" htmlFor="password" error={fieldErrors?.password} required>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              required
            />
          </Field>

          <div className="flex justify-end">
            <Link
              href="/recuperar-senha"
              className="text-xs text-ink-muted transition-colors hover:text-gold-400"
            >
              Esqueci minha senha
            </Link>
          </div>

          <SubmitButton className="w-full" pendingLabel="Entrando…">
            Entrar
          </SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
