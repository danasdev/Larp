"use client";

import { Plus, Trash2 } from "lucide-react";
import { useActionState, useState, type ReactNode } from "react";

import { FormModal, type FieldErrors } from "@/components/admin/form-modal";
import { ScorePicker } from "@/components/admin/score-picker";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Checkbox, Field, FormGrid, Input, RadioCard, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  CHALLENGE_SCOPES,
  CHALLENGE_SCOPE_LABELS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
} from "@/lib/domain/enums";
import { IDLE } from "@/lib/form-state";
import {
  deleteChallengeAction,
  reviewSubmissionAction,
  saveChallengeAction,
} from "@/server/actions/admin.challenges.actions";

export type ChallengeValues = {
  id: string;
  moduleId: string | null;
  title: string;
  description: string;
  objective: string | null;
  instructions: string | null;
  materialsNeeded: string | null;
  scope: string;
  difficulty: string;
  xpReward: number;
  dueAt: Date | null;
  published: boolean;
  allowResubmission: boolean;
  criteria: { id: string; label: string }[];
};

/** Converte para o formato aceito por `<input type="datetime-local">`. */
function toLocalInput(date: Date | null): string {
  if (!date) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function ChallengeFormModal({
  trigger,
  challenge,
  modules,
}: {
  trigger: ReactNode;
  challenge?: ChallengeValues;
  modules: { id: string; code: string; title: string }[];
}) {
  const [criteria, setCriteria] = useState<string[]>(
    challenge?.criteria.length ? challenge.criteria.map((item) => item.label) : [""],
  );

  return (
    <FormModal
      trigger={trigger}
      title={challenge ? "Editar desafio" : "Novo desafio"}
      description="Desafios práticos são o coração do bootcamp."
      action={saveChallengeAction.bind(null, challenge?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <Field label="Título" htmlFor="challengeTitle" error={errors?.title} required>
            <Input
              id="challengeTitle"
              name="title"
              defaultValue={challenge?.title ?? ""}
              placeholder="Faça um LED acender utilizando um botão"
              required
            />
          </Field>

          <Field
            label="Descrição"
            htmlFor="challengeDescription"
            hint="Aceita Markdown simples."
            error={errors?.description}
            required
          >
            <Textarea
              id="challengeDescription"
              name="description"
              rows={5}
              defaultValue={challenge?.description ?? ""}
              required
            />
          </Field>

          <Field label="Objetivo" htmlFor="challengeObjective" error={errors?.objective}>
            <Textarea
              id="challengeObjective"
              name="objective"
              rows={2}
              defaultValue={challenge?.objective ?? ""}
            />
          </Field>

          <Field label="Instruções" htmlFor="challengeInstructions" error={errors?.instructions}>
            <Textarea
              id="challengeInstructions"
              name="instructions"
              rows={4}
              defaultValue={challenge?.instructions ?? ""}
            />
          </Field>

          <Field
            label="Materiais necessários"
            htmlFor="materialsNeeded"
            error={errors?.materialsNeeded}
          >
            <Textarea
              id="materialsNeeded"
              name="materialsNeeded"
              rows={3}
              defaultValue={challenge?.materialsNeeded ?? ""}
              placeholder="1x Arduino Uno&#10;1x LED&#10;1x resistor 220Ω"
            />
          </Field>

          <FormGrid>
            <Field label="Módulo" htmlFor="challengeModule" error={errors?.moduleId}>
              <Select
                id="challengeModule"
                name="moduleId"
                defaultValue={challenge?.moduleId ?? ""}
              >
                <option value="">Sem módulo</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.code} — {module.title}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Escopo" htmlFor="scope" error={errors?.scope} required>
              <Select id="scope" name="scope" defaultValue={challenge?.scope ?? "INDIVIDUAL"}>
                {CHALLENGE_SCOPES.map((scope) => (
                  <option key={scope} value={scope}>
                    {CHALLENGE_SCOPE_LABELS[scope]}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <FormGrid className="sm:grid-cols-3">
            <Field label="Dificuldade" htmlFor="challengeDifficulty">
              <Select
                id="challengeDifficulty"
                name="difficulty"
                defaultValue={challenge?.difficulty ?? "EASY"}
              >
                {DIFFICULTIES.map((option) => (
                  <option key={option} value={option}>
                    {DIFFICULTY_LABELS[option]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="XP" htmlFor="challengeXp" error={errors?.xpReward}>
              <Input
                id="challengeXp"
                name="xpReward"
                type="number"
                min={0}
                defaultValue={challenge?.xpReward ?? 50}
              />
            </Field>

            <Field label="Prazo" htmlFor="dueAt" error={errors?.dueAt}>
              <Input
                id="dueAt"
                name="dueAt"
                type="datetime-local"
                defaultValue={toLocalInput(challenge?.dueAt ?? null)}
              />
            </Field>
          </FormGrid>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink">Critérios de avaliação</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCriteria((current) => [...current, ""])}
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar
              </Button>
            </div>

            {criteria.map((criterion, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  name="criteriaLabels"
                  value={criterion}
                  onChange={(event) =>
                    setCriteria((current) =>
                      current.map((item, i) => (i === index ? event.target.value : item)),
                    )
                  }
                  placeholder="Ex.: Funcionamento do circuito"
                />
                {criteria.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setCriteria((current) => current.filter((_, i) => i !== index))}
                    aria-label="Remover critério"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Checkbox
              name="published"
              label="Publicado"
              description="Ao publicar, todos os participantes recebem uma notificação."
              defaultChecked={challenge?.published ?? false}
            />
            <Checkbox
              name="allowResubmission"
              label="Permitir reenvio após aprovação"
              defaultChecked={challenge?.allowResubmission ?? true}
            />
          </div>
        </>
      )}
    </FormModal>
  );
}

export function DeleteChallengeButton({ challengeId }: { challengeId: string }) {
  return (
    <ActionButton
      action={() => deleteChallengeAction(challengeId)}
      variant="danger"
      size="sm"
      confirm="Excluir este desafio e todas as entregas associadas?"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

// ---------------------------------------------------------------- correção

export function ReviewForm({
  submissionId,
  criteria,
  defaultXp,
  currentScores,
  currentFeedback,
}: {
  submissionId: string;
  criteria: { id: string; label: string; maxScore: number }[];
  defaultXp: number;
  currentScores: { criterionId: string; score: number }[];
  currentFeedback: string | null;
}) {
  const [state, formAction] = useActionState(reviewSubmissionAction, IDLE);
  const scoreOf = (criterionId: string) =>
    currentScores.find((entry) => entry.criterionId === criterionId)?.score;

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="submissionId" value={submissionId} />

          <FormFeedback state={state} />

          {criteria.length > 0 && (
            <div className="space-y-4">
              <p className="label-tech">Critérios do desafio</p>

              {criteria.map((criterion) => (
                <ScorePicker
                  key={criterion.id}
                  criterionId={criterion.id}
                  label={criterion.label}
                  max={criterion.maxScore}
                  defaultValue={scoreOf(criterion.id) ?? 0}
                />
              ))}
            </div>
          )}

          <Field
            label="Retorno para o participante"
            htmlFor="feedback"
            hint="Escreva o que funcionou e o que pode melhorar. Este texto é lido por quem entregou."
          >
            <Textarea
              id="feedback"
              name="feedback"
              rows={5}
              defaultValue={currentFeedback ?? ""}
              placeholder="O circuito funcionou corretamente. Para a próxima, tente organizar melhor a fiação…"
            />
          </Field>

          <Field
            label="XP a conceder"
            htmlFor="xpOverride"
            hint={`Padrão do desafio: ${defaultXp} XP. O XP só é creditado na aprovação.`}
          >
            <Input
              id="xpOverride"
              name="xpOverride"
              type="number"
              min={0}
              defaultValue={defaultXp}
            />
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Decisão</p>
            <div className="grid gap-2 sm:grid-cols-3">
              <RadioCard name="status" value="APPROVED" label="Aprovar" required />
              <RadioCard name="status" value="CHANGES_REQUESTED" label="Solicitar correção" />
              <RadioCard name="status" value="UNDER_REVIEW" label="Manter em avaliação" />
            </div>
          </div>

          <SubmitButton pendingLabel="Registrando…">Registrar avaliação</SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
