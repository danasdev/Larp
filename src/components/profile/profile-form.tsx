"use client";

import { useActionState } from "react";

import { Card, CardBody } from "@/components/ui/card";
import { Avatar } from "@/components/ui/data";
import { FormFeedback } from "@/components/ui/feedback";
import { FileInput } from "@/components/ui/file-input";
import { Checkbox, Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  AVAILABILITY_OPTIONS,
  INTEREST_OPTIONS,
  PERIOD_OPTIONS,
} from "@/lib/validation/auth";
import { changePasswordAction, updateProfileAction } from "@/server/actions/auth.actions";
import { IDLE } from "@/lib/form-state";

export type ProfileValues = {
  fullName: string;
  phone: string | null;
  course: string | null;
  period: string | null;
  availability: string | null;
  priorExperience: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarFileId: string | null;
  interests: string[];
};

export function ProfileForm({ values }: { values: ProfileValues }) {
  const [state, formAction] = useActionState(updateProfileAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-5">
          <FormFeedback state={state} />

          <Field label="Nome completo" htmlFor="fullName" error={fieldErrors?.fullName} required>
            <Input id="fullName" name="fullName" defaultValue={values.fullName} required />
          </Field>

          <Field label="Foto de perfil" error={fieldErrors?.avatarFile}>
            <div className="space-y-3">
              {values.avatarUrl && (
                <div className="flex items-center gap-3">
                  <Avatar name={values.fullName} src={values.avatarUrl} size="lg" />
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
                    <input
                      type="checkbox"
                      name="removeAvatar"
                      className="h-4 w-4 accent-gold-500"
                    />
                    Remover foto atual
                  </label>
                </div>
              )}

              <FileInput
                name="avatarFile"
                scope="AVATAR"
                label={values.avatarUrl ? "Trocar por outra foto" : "Enviar foto do computador"}
              />

              <details className="text-xs text-ink-dim">
                <summary className="cursor-pointer hover:text-ink-muted">
                  Preferir usar o endereço de uma imagem já hospedada
                </summary>
                <Input
                  name="avatarUrl"
                  type="url"
                  defaultValue={values.avatarFileId ? "" : (values.avatarUrl ?? "")}
                  placeholder="https://…"
                  className="mt-2"
                  aria-label="Endereço da foto de perfil"
                />
              </details>
            </div>
          </Field>

          <FormGrid>
            <Field label="Curso" htmlFor="course" error={fieldErrors?.course}>
              <Input id="course" name="course" defaultValue={values.course ?? ""} />
            </Field>

            <Field label="Período" htmlFor="period" error={fieldErrors?.period}>
              <Select id="period" name="period" defaultValue={values.period ?? ""}>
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
              <Input id="phone" name="phone" type="tel" defaultValue={values.phone ?? ""} />
            </Field>

            <Field label="Disponibilidade" htmlFor="availability" error={fieldErrors?.availability}>
              <Select id="availability" name="availability" defaultValue={values.availability ?? ""}>
                <option value="">Selecione</option>
                {AVAILABILITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <Field label="Sobre você" htmlFor="bio" error={fieldErrors?.bio}>
            <Textarea id="bio" name="bio" rows={3} defaultValue={values.bio ?? ""} />
          </Field>

          <Field
            label="Experiência prévia"
            htmlFor="priorExperience"
            error={fieldErrors?.priorExperience}
          >
            <Textarea
              id="priorExperience"
              name="priorExperience"
              rows={3}
              defaultValue={values.priorExperience ?? ""}
            />
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Áreas de interesse</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {INTEREST_OPTIONS.map((interest) => (
                <Checkbox
                  key={interest}
                  name="interests"
                  value={interest}
                  label={interest}
                  defaultChecked={values.interests.includes(interest)}
                />
              ))}
            </div>
          </div>

          <SubmitButton pendingLabel="Salvando…">Salvar alterações</SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}

export function PasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, IDLE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-4">
          <FormFeedback state={state} />

          <Field
            label="Senha atual"
            htmlFor="currentPassword"
            error={fieldErrors?.currentPassword}
            required
          >
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>

          <FormGrid>
            <Field label="Nova senha" htmlFor="newPassword" error={fieldErrors?.password} required>
              <Input
                id="newPassword"
                name="password"
                type="password"
                autoComplete="new-password"
                required
              />
            </Field>

            <Field
              label="Confirmar nova senha"
              htmlFor="confirmNewPassword"
              error={fieldErrors?.confirmPassword}
              required
            >
              <Input
                id="confirmNewPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
              />
            </Field>
          </FormGrid>

          <SubmitButton variant="secondary" pendingLabel="Alterando…">
            Alterar senha
          </SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
