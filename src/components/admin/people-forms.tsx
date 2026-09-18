"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useTransition, type ReactNode } from "react";

import { FormModal, type FieldErrors } from "@/components/admin/form-modal";
import { ScorePicker } from "@/components/admin/score-picker";
import { ActionButton } from "@/components/ui/action-button";
import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Checkbox, Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  EVALUATION_CONTEXTS,
  EVALUATION_CONTEXT_LABELS,
  EVALUATION_SCALE,
  PARTICIPANT_STATUSES,
  PARTICIPANT_STATUS_LABELS,
  SHIFTS,
  SHIFT_LABELS,
} from "@/lib/domain/enums";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/domain/roles";
import { IDLE } from "@/lib/form-state";
import {
  addNoteAction,
  adjustXpAction,
  deleteCohortAction,
  deleteParticipantAction,
  saveCohortAction,
  saveEvaluationAction,
  updateParticipantAction,
  updateParticipantStatusAction,
} from "@/server/actions/admin.people.actions";

/** Alteração rápida de status direto na listagem. */
export function StatusSelect({ userId, status }: { userId: string; status: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
      disabled={pending}
      aria-label="Status no processo"
      className="h-8 w-auto min-w-36 text-xs"
      onChange={(event) => {
        const next = event.target.value;
        startTransition(() => {
          void updateParticipantStatusAction(userId, next);
        });
      }}
    >
      {PARTICIPANT_STATUSES.map((option) => (
        <option key={option} value={option}>
          {PARTICIPANT_STATUS_LABELS[option]}
        </option>
      ))}
    </Select>
  );
}

export type CohortOption = { id: string; name: string };

/** Rótulos da escala 1..5 usados no seletor de nota. */
const SCALE_LABELS: Record<number, string> = Object.fromEntries(
  EVALUATION_SCALE.map((item) => [item.score, item.label]),
);

// -------------------------------------------------------------- participante

export type ParticipantValues = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  course: string | null;
  period: string | null;
  availability: string | null;
  cohortId: string | null;
  active: boolean;
};

export function ParticipantFormModal({
  trigger,
  participant,
  cohorts,
}: {
  trigger: ReactNode;
  participant: ParticipantValues;
  cohorts: CohortOption[];
}) {
  return (
    <FormModal
      trigger={trigger}
      title="Editar participante"
      description="Dados cadastrais, papel na plataforma e situação no processo."
      action={updateParticipantAction}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <input type="hidden" name="userId" value={participant.id} />

          <Field label="Nome completo" htmlFor="pFullName" error={errors?.fullName} required>
            <Input id="pFullName" name="fullName" defaultValue={participant.fullName} required />
          </Field>

          <Field label="E-mail" htmlFor="pEmail" error={errors?.email} required>
            <Input id="pEmail" name="email" type="email" defaultValue={participant.email} required />
          </Field>

          <FormGrid>
            <Field label="Papel" htmlFor="pRole" error={errors?.role} required>
              <Select id="pRole" name="role" defaultValue={participant.role}>
                {(Object.values(ROLES) as Role[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Status no processo" htmlFor="pStatus" error={errors?.status} required>
              <Select id="pStatus" name="status" defaultValue={participant.status}>
                {PARTICIPANT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {PARTICIPANT_STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <FormGrid>
            <Field label="Curso" htmlFor="pCourse">
              <Input id="pCourse" name="course" defaultValue={participant.course ?? ""} />
            </Field>

            <Field label="Período" htmlFor="pPeriod">
              <Input id="pPeriod" name="period" defaultValue={participant.period ?? ""} />
            </Field>
          </FormGrid>

          <FormGrid>
            <Field label="Disponibilidade" htmlFor="pAvailability">
              <Input
                id="pAvailability"
                name="availability"
                defaultValue={participant.availability ?? ""}
              />
            </Field>

            <Field label="Turma" htmlFor="pCohort">
              <Select id="pCohort" name="cohortId" defaultValue={participant.cohortId ?? ""}>
                <option value="">Sem turma</option>
                {cohorts.map((cohort) => (
                  <option key={cohort.id} value={cohort.id}>
                    {cohort.name}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <Checkbox
            name="active"
            label="Conta ativa"
            description="Contas inativas não conseguem acessar a plataforma."
            defaultChecked={participant.active}
          />
        </>
      )}
    </FormModal>
  );
}

// --------------------------------------------------------------------- XP

export function XpAdjustForm({ userId }: { userId: string }) {
  const [state, formAction] = useActionState(adjustXpAction, IDLE);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />

      <FormFeedback state={state} />

      <FormGrid>
        <Field
          label="XP"
          htmlFor="xpAmount"
          hint="Use valores negativos para descontar."
          error={errors?.amount}
          required
        >
          <Input id="xpAmount" name="amount" type="number" placeholder="50" required />
        </Field>

        <Field label="Motivo" htmlFor="xpDescription" error={errors?.description} required>
          <Input
            id="xpDescription"
            name="description"
            placeholder="Participação na atividade presencial"
            required
          />
        </Field>
      </FormGrid>

      <SubmitButton size="sm" variant="secondary" pendingLabel="Registrando…">
        Registrar ajuste
      </SubmitButton>
    </form>
  );
}

// ---------------------------------------------------------------- observação

export function NoteForm({ userId }: { userId: string }) {
  const [state, formAction] = useActionState(addNoteAction, IDLE);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />

      <FormFeedback state={state} />

      <Textarea
        name="body"
        rows={3}
        placeholder="Observação interna sobre o participante…"
        required
      />

      <SubmitButton size="sm" variant="secondary" pendingLabel="Salvando…">
        Adicionar observação
      </SubmitButton>
    </form>
  );
}

// ----------------------------------------------------------------- avaliação

export function EvaluationForm({
  userId,
  criteria,
}: {
  userId: string;
  criteria: { id: string; label: string; description: string | null }[];
}) {
  const [state, formAction] = useActionState(saveEvaluationAction, IDLE);

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="userId" value={userId} />

          <FormFeedback state={state} />

          <Field label="Contexto" htmlFor="evalContext">
            <Select id="evalContext" name="context" defaultValue="BOOTCAMP">
              {EVALUATION_CONTEXTS.map((context) => (
                <option key={context} value={context}>
                  {EVALUATION_CONTEXT_LABELS[context]}
                </option>
              ))}
            </Select>
          </Field>

          <div className="space-y-4">
            {criteria.map((criterion) => (
              <ScorePicker
                key={criterion.id}
                criterionId={criterion.id}
                label={criterion.label}
                description={criterion.description}
                max={EVALUATION_SCALE.length}
                scaleLabels={SCALE_LABELS}
              />
            ))}
          </div>

          <Field
            label="Observação"
            htmlFor="evalNote"
            hint="Descreva a evolução observada. Este texto fica visível para o participante."
          >
            <Textarea
              id="evalNote"
              name="note"
              rows={4}
              placeholder="Evoluiu bastante durante a semana. Inicialmente demonstrava dificuldade com lógica, mas passou a resolver os problemas de forma mais independente."
            />
          </Field>

          <SubmitButton pendingLabel="Registrando…">Registrar avaliação</SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}

// -------------------------------------------------------------------- turmas

export type CohortValues = {
  id: string;
  code: string;
  name: string;
  shift: string;
  startTime: string | null;
  endTime: string | null;
  description: string | null;
  active: boolean;
};

export function CohortFormModal({
  trigger,
  cohort,
}: {
  trigger: ReactNode;
  cohort?: CohortValues;
}) {
  return (
    <FormModal
      trigger={trigger}
      title={cohort ? "Editar turma" : "Nova turma"}
      description="Turmas organizam os participantes por turno e horário."
      action={saveCohortAction.bind(null, cohort?.id ?? null)}
    >
      {(errors: FieldErrors) => (
        <>
          <FormGrid>
            <Field label="Código" htmlFor="cohortCode" hint="Ex.: A" error={errors?.code} required>
              <Input id="cohortCode" name="code" defaultValue={cohort?.code ?? ""} required />
            </Field>

            <Field label="Turno" htmlFor="cohortShift" error={errors?.shift} required>
              <Select id="cohortShift" name="shift" defaultValue={cohort?.shift ?? "MANHA"}>
                {SHIFTS.map((shift) => (
                  <option key={shift} value={shift}>
                    {SHIFT_LABELS[shift]}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <Field label="Nome" htmlFor="cohortName" error={errors?.name} required>
            <Input
              id="cohortName"
              name="name"
              defaultValue={cohort?.name ?? ""}
              placeholder="Turma A — Manhã"
              required
            />
          </Field>

          <FormGrid>
            <Field label="Início" htmlFor="startTime">
              <Input
                id="startTime"
                name="startTime"
                type="time"
                defaultValue={cohort?.startTime ?? ""}
              />
            </Field>

            <Field label="Término" htmlFor="endTime">
              <Input id="endTime" name="endTime" type="time" defaultValue={cohort?.endTime ?? ""} />
            </Field>
          </FormGrid>

          <Field label="Descrição" htmlFor="cohortDescription">
            <Textarea
              id="cohortDescription"
              name="description"
              rows={2}
              defaultValue={cohort?.description ?? ""}
            />
          </Field>

          <Checkbox name="active" label="Turma ativa" defaultChecked={cohort?.active ?? true} />
        </>
      )}
    </FormModal>
  );
}

/**
 * Remoção definitiva de um participante.
 *
 * Pede confirmação com o nome escrito por extenso porque o cascade leva junto
 * progresso, entregas, presenças e avaliações — não há como desfazer.
 */
export function DeleteParticipantButton({
  userId,
  fullName,
}: {
  userId: string;
  fullName: string;
}) {
  return (
    <ActionButton
      action={() => deleteParticipantAction(userId)}
      variant="ghost"
      size="sm"
      title={`Remover ${fullName}`}
      confirm={`Remover ${fullName} definitivamente?\n\nIsto apaga progresso, entregas, presenças e avaliações — não dá para desfazer.\n\nPara apenas encerrar a participação sem perder o histórico, mude o status para "Desligado".`}
    >
      <Trash2 className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

export function DeleteCohortButton({ cohortId }: { cohortId: string }) {
  return (
    <ActionButton
      action={() => deleteCohortAction(cohortId)}
      variant="danger"
      size="sm"
      confirm="Excluir esta turma?"
    >
      Excluir
    </ActionButton>
  );
}
