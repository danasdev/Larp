"use client";

import { useActionState, useState } from "react";

import { Card, CardBody } from "@/components/ui/card";
import { Alert, FormFeedback } from "@/components/ui/feedback";
import { Checkbox, Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  KNOWN_TOOLS,
  PROGRAMMING_LANGUAGES,
  SHIFTS,
  SHIFT_LABELS,
  SKILL_LEVELS,
  WEEKDAYS,
} from "@/lib/domain/enums";
import { IDLE } from "@/lib/form-state";
import { INTEREST_OPTIONS, PERIOD_OPTIONS } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";
import { saveApplicationAction } from "@/server/actions/application.actions";

export type ApplicationValues = {
  course: string;
  period: string;
  registration: string | null;
  preferredShift: string;
  availableDaysList: string[];
  weeklyHours: number;
  scheduleNotes: string | null;
  programmingLevel: number;
  electronicsLevel: number;
  roboticsLevel: number;
  knownLanguagesList: string[];
  knownToolsList: string[];
  motivation: string;
  interestsList: string[];
  expectations: string | null;
  previousExperience: string | null;
  hasCompeted: boolean;
  status: string;
} | null;

/** Autoavaliação 1–5 com a descrição de cada degrau. */
function SkillScale({
  name,
  label,
  hint,
  defaultValue,
}: {
  name: string;
  label: string;
  hint: string;
  defaultValue: number;
}) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div>
      <input type="hidden" name={name} value={value} />

      <p className="text-sm font-medium text-ink">{label}</p>
      <p className="mb-2 text-xs text-ink-dim">{hint}</p>

      <div className="space-y-1.5">
        {SKILL_LEVELS.map((item) => (
          <button
            key={item.level}
            type="button"
            onClick={() => setValue(item.level)}
            aria-pressed={value === item.level}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
              value === item.level
                ? "border-gold-500/60 bg-gold-500/10 text-gold-200"
                : "border-line bg-void text-ink-muted hover:border-line-strong hover:text-ink",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs",
                value === item.level
                  ? "border-gold-500/60 text-gold-300"
                  : "border-line text-ink-dim",
              )}
            >
              {item.level}
            </span>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ApplicationForm({ values }: { values: ApplicationValues }) {
  const [state, formAction] = useActionState(saveApplicationAction, IDLE);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  const submitted = values?.status === "SUBMITTED";

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-8">
          <FormFeedback state={state} />

          {submitted && (
            <Alert tone="success" title="Inscrição enviada">
              Você ainda pode ajustar as respostas e reenviar enquanto o processo estiver
              aberto.
            </Alert>
          )}

          {/* -------------------------------------------------------- acadêmico */}
          <fieldset className="space-y-4">
            <legend className="label-tech mb-3">1. Dados acadêmicos</legend>

            <FormGrid>
              <Field label="Curso" htmlFor="course" error={errors?.course} required>
                <Input
                  id="course"
                  name="course"
                  defaultValue={values?.course ?? ""}
                  placeholder="Engenharia de Computação"
                  required
                />
              </Field>

              <Field label="Período" htmlFor="period" error={errors?.period} required>
                <Select id="period" name="period" defaultValue={values?.period ?? ""} required>
                  <option value="">Selecione</option>
                  {PERIOD_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>
            </FormGrid>

            <Field
              label="Matrícula"
              htmlFor="registration"
              hint="Opcional — ajuda a organização a confirmar seu vínculo."
              error={errors?.registration}
            >
              <Input
                id="registration"
                name="registration"
                defaultValue={values?.registration ?? ""}
              />
            </Field>
          </fieldset>

          {/* --------------------------------------------------- disponibilidade */}
          <fieldset className="space-y-4 border-t border-line pt-6">
            <legend className="label-tech mb-3">2. Disponibilidade</legend>

            <FormGrid>
              <Field
                label="Turno que prefere"
                htmlFor="preferredShift"
                error={errors?.preferredShift}
                required
              >
                <Select
                  id="preferredShift"
                  name="preferredShift"
                  defaultValue={values?.preferredShift ?? ""}
                  required
                >
                  <option value="">Selecione</option>
                  {SHIFTS.map((shift) => (
                    <option key={shift} value={SHIFT_LABELS[shift]}>
                      {SHIFT_LABELS[shift]}
                    </option>
                  ))}
                  <option value="Indiferente">Indiferente</option>
                </Select>
              </Field>

              <Field
                label="Horas por semana"
                htmlFor="weeklyHours"
                hint="Quanto tempo você consegue dedicar, de verdade."
                error={errors?.weeklyHours}
              >
                <Input
                  id="weeklyHours"
                  name="weeklyHours"
                  type="number"
                  min={0}
                  max={60}
                  defaultValue={values?.weeklyHours ?? 4}
                />
              </Field>
            </FormGrid>

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">Dias disponíveis</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {WEEKDAYS.map((day) => (
                  <Checkbox
                    key={day}
                    name="availableDays"
                    value={day}
                    label={day}
                    defaultChecked={values?.availableDaysList.includes(day)}
                  />
                ))}
              </div>
            </div>

            <Field
              label="Conflitos de horário"
              htmlFor="scheduleNotes"
              hint="Estágio, trabalho, outra atividade — conte para a organização considerar."
              error={errors?.scheduleNotes}
            >
              <Textarea
                id="scheduleNotes"
                name="scheduleNotes"
                rows={2}
                defaultValue={values?.scheduleNotes ?? ""}
              />
            </Field>
          </fieldset>

          {/* ------------------------------------------------------ conhecimento */}
          <fieldset className="space-y-5 border-t border-line pt-6">
            <legend className="label-tech mb-1">3. Conhecimento atual</legend>
            <p className="text-sm text-ink-muted">
              Responda com sinceridade. A trilha começa do zero — não saber nada aqui não
              tira ninguém do processo, e a organização acompanha justamente a evolução.
            </p>

            <div className="grid gap-5 lg:grid-cols-3">
              <SkillScale
                name="programmingLevel"
                label="Programação"
                hint="Lógica, algoritmos, qualquer linguagem."
                defaultValue={values?.programmingLevel ?? 1}
              />
              <SkillScale
                name="electronicsLevel"
                label="Eletrônica"
                hint="Circuitos, protoboard, componentes."
                defaultValue={values?.electronicsLevel ?? 1}
              />
              <SkillScale
                name="roboticsLevel"
                label="Robótica"
                hint="Arduino, sensores, motores."
                defaultValue={values?.roboticsLevel ?? 1}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">Linguagens que já usou</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PROGRAMMING_LANGUAGES.map((language) => (
                  <Checkbox
                    key={language}
                    name="knownLanguages"
                    value={language}
                    label={language}
                    defaultChecked={values?.knownLanguagesList.includes(language)}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">Ferramentas que já usou</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {KNOWN_TOOLS.map((tool) => (
                  <Checkbox
                    key={tool}
                    name="knownTools"
                    value={tool}
                    label={tool}
                    defaultChecked={values?.knownToolsList.includes(tool)}
                  />
                ))}
              </div>
            </div>
          </fieldset>

          {/* ---------------------------------------------------------- interesse */}
          <fieldset className="space-y-4 border-t border-line pt-6">
            <legend className="label-tech mb-3">4. Interesse</legend>

            <Field
              label="Por que você quer entrar na LARP?"
              htmlFor="motivation"
              hint="Esta é a resposta que a organização mais lê. Escreva com suas palavras."
              error={errors?.motivation}
              required
            >
              <Textarea
                id="motivation"
                name="motivation"
                rows={5}
                defaultValue={values?.motivation ?? ""}
                placeholder="Sempre quis entender como um robô decide o que fazer…"
                required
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
                    defaultChecked={values?.interestsList.includes(interest)}
                  />
                ))}
              </div>
            </div>

            <Field
              label="O que você espera do bootcamp?"
              htmlFor="expectations"
              error={errors?.expectations}
            >
              <Textarea
                id="expectations"
                name="expectations"
                rows={3}
                defaultValue={values?.expectations ?? ""}
              />
            </Field>
          </fieldset>

          {/* --------------------------------------------------------- experiência */}
          <fieldset className="space-y-4 border-t border-line pt-6">
            <legend className="label-tech mb-3">5. Experiência prévia</legend>

            <Field
              label="Projetos ou atividades que já fez"
              htmlFor="previousExperience"
              hint="Feira de ciências, curso, projeto pessoal, nada disso — tudo vale."
              error={errors?.previousExperience}
            >
              <Textarea
                id="previousExperience"
                name="previousExperience"
                rows={4}
                defaultValue={values?.previousExperience ?? ""}
              />
            </Field>

            <Checkbox
              name="hasCompeted"
              label="Já participei de alguma competição de robótica ou programação"
              defaultChecked={values?.hasCompeted ?? false}
            />
          </fieldset>

          <div className="flex flex-wrap gap-2 border-t border-line pt-6">
            <SubmitButton name="submit" value="on" size="lg" pendingLabel="Enviando…">
              {submitted ? "Reenviar inscrição" : "Enviar inscrição"}
            </SubmitButton>

            <button
              type="submit"
              className="rounded-lg border border-line px-4 py-2 text-sm text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              Salvar rascunho
            </button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
