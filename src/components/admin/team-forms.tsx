"use client";

import { KeyRound, Trash2 } from "lucide-react";
import { useActionState, useState, type ReactNode } from "react";

import { FormModal, type FieldErrors } from "@/components/admin/form-modal";
import { ActionButton } from "@/components/ui/action-button";
import { Alert, FormFeedback } from "@/components/ui/feedback";
import { Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { TEAM_STATUSES, TEAM_STATUS_LABELS } from "@/lib/domain/enums";
import { IDLE } from "@/lib/form-state";
import {
  assignMemberAction,
  createTeamAction,
  deleteTeamAction,
  regeneratePinAction,
  removeMemberAction,
  setTeamStatusAction,
  updateTeamAction,
} from "@/server/actions/admin.teams.actions";

export type TeamValues = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  color: string;
  emblem: string | null;
  maxMembers: number;
  cohortId: string | null;
  status: string;
};

const PALETTE = ["#F5B301", "#4EA8DE", "#34C98A", "#E5484D", "#A78BFA", "#F97316"];

function TeamFields({
  team,
  cohorts,
  errors,
  nextCode,
}: {
  team?: TeamValues;
  cohorts: { id: string; name: string }[];
  errors: FieldErrors;
  nextCode?: string;
}) {
  const [color, setColor] = useState(team?.color ?? PALETTE[0]);

  return (
    <>
      <FormGrid>
        <Field label="Identificador" htmlFor="teamCode" hint="Ex.: 07" error={errors?.code} required>
          <Input id="teamCode" name="code" defaultValue={team?.code ?? nextCode ?? ""} required />
        </Field>

        <Field label="Máximo de integrantes" htmlFor="maxMembers" error={errors?.maxMembers}>
          <Input
            id="maxMembers"
            name="maxMembers"
            type="number"
            min={1}
            max={30}
            defaultValue={team?.maxMembers ?? 6}
          />
        </Field>
      </FormGrid>

      <Field label="Nome" htmlFor="teamName" error={errors?.name} required>
        <Input
          id="teamName"
          name="name"
          defaultValue={team?.name ?? ""}
          placeholder="Circuit Breakers"
          required
        />
      </Field>

      <Field label="Descrição" htmlFor="teamDescription">
        <Textarea
          id="teamDescription"
          name="description"
          rows={2}
          defaultValue={team?.description ?? ""}
        />
      </Field>

      <FormGrid>
        <Field label="Emblema" htmlFor="emblem" hint="Um emoji opcional.">
          <Input
            id="emblem"
            name="emblem"
            maxLength={4}
            defaultValue={team?.emblem ?? ""}
            placeholder="⚡"
          />
        </Field>

        <Field label="Turma" htmlFor="teamCohort">
          <Select id="teamCohort" name="cohortId" defaultValue={team?.cohortId ?? ""}>
            <option value="">Sem turma</option>
            {cohorts.map((cohort) => (
              <option key={cohort.id} value={cohort.id}>
                {cohort.name}
              </option>
            ))}
          </Select>
        </Field>
      </FormGrid>

      <Field label="Cor da equipe" htmlFor="teamColor" error={errors?.color}>
        <div className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="color" value={color} />
          {PALETTE.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setColor(option)}
              aria-label={`Cor ${option}`}
              aria-pressed={color === option}
              className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                color === option ? "scale-110 border-ink" : "border-transparent"
              }`}
              style={{ backgroundColor: option }}
            />
          ))}
          <input
            id="teamColor"
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className="h-8 w-12 cursor-pointer rounded border border-line bg-void p-0.5"
            aria-label="Cor personalizada"
          />
        </div>
      </Field>

      {team && (
        <Field label="Status" htmlFor="teamStatus">
          <Select id="teamStatus" name="status" defaultValue={team.status}>
            {TEAM_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TEAM_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </Field>
      )}
    </>
  );
}

/**
 * Criação de equipe.
 *
 * O diálogo continua aberto após salvar para exibir o PIN gerado — é a
 * única oportunidade de vê-lo, já que ele é armazenado com hash.
 */
export function CreateTeamModal({
  trigger,
  cohorts,
  nextCode,
}: {
  trigger: ReactNode;
  cohorts: { id: string; name: string }[];
  nextCode: string;
}) {
  return (
    <FormModal
      trigger={trigger}
      title="Nova equipe"
      description="O PIN será exibido uma única vez, ao salvar."
      action={createTeamAction}
      submitLabel="Criar equipe"
      size="lg"
      keepOpenOnSuccess
    >
      {(errors: FieldErrors) => (
        <>
          <TeamFields cohorts={cohorts} errors={errors} nextCode={nextCode} />

          <Field
            label="PIN (opcional)"
            htmlFor="teamPin"
            hint="Deixe em branco para gerar um PIN de 6 dígitos automaticamente."
            error={errors?.pin}
          >
            <Input
              id="teamPin"
              name="pin"
              inputMode="numeric"
              maxLength={8}
              placeholder="Gerar automaticamente"
              className="font-mono tracking-widest"
            />
          </Field>
        </>
      )}
    </FormModal>
  );
}

export function EditTeamModal({
  trigger,
  team,
  cohorts,
}: {
  trigger: ReactNode;
  team: TeamValues;
  cohorts: { id: string; name: string }[];
}) {
  return (
    <FormModal
      trigger={trigger}
      title="Editar equipe"
      action={updateTeamAction.bind(null, team.id)}
      size="lg"
    >
      {(errors: FieldErrors) => <TeamFields team={team} cohorts={cohorts} errors={errors} />}
    </FormModal>
  );
}

/** Regeneração do PIN, com exibição única do novo valor. */
export function RegeneratePinModal({ teamId }: { teamId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(regeneratePinAction.bind(null, teamId), IDLE);

  const pin =
    state.status === "success" && state.data && typeof state.data === "object"
      ? (state.data as { pin?: string }).pin
      : undefined;

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-gold-500/40 hover:text-gold-300"
        >
          <KeyRound className="h-3.5 w-3.5" />
          Gerar novo PIN
        </button>
      }
      title="Gerar novo PIN"
      description="O PIN atual deixa de funcionar imediatamente."
      size="sm"
    >
      <form action={formAction} className="space-y-4">
        {pin ? (
          <Alert tone="success" title="Novo PIN gerado">
            <p className="mb-2">Anote agora — ele não poderá ser consultado depois.</p>
            <p className="font-mono text-2xl tracking-[0.35em] text-gold-300">{pin}</p>
          </Alert>
        ) : (
          <>
            <FormFeedback state={state} />

            <Field
              label="PIN personalizado (opcional)"
              htmlFor="newPin"
              hint="De 4 a 8 dígitos. Em branco, gera automaticamente."
            >
              <Input
                id="newPin"
                name="pin"
                inputMode="numeric"
                maxLength={8}
                className="font-mono tracking-widest"
              />
            </Field>

            <SubmitButton pendingLabel="Gerando…">Gerar PIN</SubmitButton>
          </>
        )}
      </form>
    </Modal>
  );
}

export function AssignMemberModal({
  teamId,
  candidates,
}: {
  teamId: string;
  candidates: { id: string; fullName: string; teamName: string | null }[];
}) {
  return (
    <FormModal
      trigger={
        <button
          type="button"
          className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-gold-500/40 hover:text-gold-300"
        >
          Adicionar integrante
        </button>
      }
      title="Adicionar integrante"
      description="Participantes já alocados são transferidos para esta equipe."
      action={assignMemberAction.bind(null, teamId)}
      submitLabel="Adicionar"
      size="sm"
    >
      <Field label="Participante" htmlFor="assignUser" required>
        <Select id="assignUser" name="userId" defaultValue="" required>
          <option value="">Selecione</option>
          {candidates.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.fullName}
              {candidate.teamName ? ` (em ${candidate.teamName})` : ""}
            </option>
          ))}
        </Select>
      </Field>
    </FormModal>
  );
}

export function RemoveMemberButton({ teamId, userId }: { teamId: string; userId: string }) {
  return (
    <ActionButton
      action={() => removeMemberAction(teamId, userId)}
      variant="ghost"
      size="sm"
      confirm="Remover este integrante da equipe?"
      title="Remover da equipe"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

export function TeamStatusButton({ teamId, status }: { teamId: string; status: string }) {
  const locked = status === "LOCKED";

  return (
    <ActionButton
      action={() => setTeamStatusAction(teamId, locked ? "OPEN" : "LOCKED")}
      variant="secondary"
      size="sm"
    >
      {locked ? "Liberar entrada" : "Bloquear entrada"}
    </ActionButton>
  );
}

export function DeleteTeamButton({ teamId }: { teamId: string }) {
  return (
    <ActionButton
      action={() => deleteTeamAction(teamId)}
      variant="danger"
      size="sm"
      confirm="Excluir esta equipe? Os integrantes ficarão sem equipe."
    >
      Excluir equipe
    </ActionButton>
  );
}
