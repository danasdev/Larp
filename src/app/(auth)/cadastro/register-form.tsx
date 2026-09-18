"use client";

import { useActionState } from "react";

import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Checkbox, Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  AVAILABILITY_OPTIONS,
  INTEREST_OPTIONS,
  PERIOD_OPTIONS,
} from "@/lib/validation/auth";
import { registerAction } from "@/server/actions/auth.actions";
import { IDLE } from "@/lib/form-state";

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Card>
      <CardBody className="space-y-6">
        <form action={formAction} className="space-y-6" noValidate>
          <FormFeedback state={state} />

          <fieldset className="space-y-4">
            <legend className="label-tech mb-3">Dados de acesso</legend>

            <Field label="Nome completo" htmlFor="fullName" error={fieldErrors?.fullName} required>
              <Input id="fullName" name="fullName" autoComplete="name" required />
            </Field>

            <FormGrid>
              <Field
                label="Nome de usuário"
                htmlFor="username"
                error={fieldErrors?.username}
                hint="Como você aparece no ranking."
                required
              >
                <Input id="username" name="username" autoComplete="nickname" required />
              </Field>

              <Field label="E-mail" htmlFor="email" error={fieldErrors?.email} required>
                <Input id="email" name="email" type="email" autoComplete="email" required />
              </Field>
            </FormGrid>

            <FormGrid>
              <Field
                label="Senha"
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
                label="Confirmar senha"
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
            </FormGrid>
          </fieldset>

          <fieldset className="space-y-4 border-t border-line pt-5">
            <legend className="label-tech mb-3">Sobre você</legend>

            <FormGrid>
              <Field label="Curso" htmlFor="course" error={fieldErrors?.course}>
                <Input id="course" name="course" placeholder="Engenharia de Computação" />
              </Field>

              <Field label="Período" htmlFor="period" error={fieldErrors?.period}>
                <Select id="period" name="period" defaultValue="">
                  <option value="">Selecione</option>
                  {PERIOD_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>
            </FormGrid>

            <FormGrid>
              <Field label="Telefone" htmlFor="phone" error={fieldErrors?.phone}>
                <Input id="phone" name="phone" type="tel" placeholder="(98) 90000-0000" />
              </Field>

              <Field label="Disponibilidade" htmlFor="availability" error={fieldErrors?.availability}>
                <Select id="availability" name="availability" defaultValue="">
                  <option value="">Selecione</option>
                  {AVAILABILITY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>
            </FormGrid>

            <Field
              label="Experiência prévia"
              htmlFor="priorExperience"
              hint="Sem experiência também é uma resposta válida — a trilha começa do zero."
              error={fieldErrors?.priorExperience}
            >
              <Textarea
                id="priorExperience"
                name="priorExperience"
                rows={3}
                placeholder="Já mexi com Arduino na escola, sei um pouco de Python…"
              />
            </Field>

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">Áreas de interesse</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {INTEREST_OPTIONS.map((interest) => (
                  <Checkbox key={interest} name="interests" value={interest} label={interest} />
                ))}
              </div>
            </div>
          </fieldset>

          <SubmitButton className="w-full" size="lg" pendingLabel="Criando conta…">
            Criar conta e começar
          </SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
