"use client";

import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { FormModal, type FieldErrors } from "@/components/admin/form-modal";
import { ActionButton } from "@/components/ui/action-button";
import { Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  type AttendanceStatus,
} from "@/lib/domain/enums";
import {
  deleteMeetingAction,
  quickAttendanceAction,
  saveMeetingAction,
  setMeetingStatusAction,
} from "@/server/actions/meeting.actions";

export type MeetingValues = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: Date;
  endsAt: Date;
  lateAfterMinutes: number;
  xpReward: number;
  cohortId: string | null;
  moduleId: string | null;
};

function toLocalInput(date: Date): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function MeetingFormModal({
  trigger,
  meeting,
  cohorts,
  modules,
}: {
  trigger: ReactNode;
  meeting?: MeetingValues;
  cohorts: { id: string; name: string }[];
  modules: { id: string; code: string; title: string }[];
}) {
  const duration = meeting
    ? Math.round((meeting.endsAt.getTime() - meeting.startsAt.getTime()) / 60_000)
    : 180;

  return (
    <FormModal
      trigger={trigger}
      title={meeting ? "Editar encontro" : "Novo encontro"}
      description="Os participantes veem a agenda e confirmam presença lendo o QR na sala."
      action={saveMeetingAction.bind(null, meeting?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <Field label="Título" htmlFor="meetingTitle" error={errors?.title} required>
            <Input
              id="meetingTitle"
              name="title"
              defaultValue={meeting?.title ?? ""}
              placeholder="Oficina de sensores"
              required
            />
          </Field>

          <Field label="Descrição" htmlFor="meetingDescription" error={errors?.description}>
            <Textarea
              id="meetingDescription"
              name="description"
              rows={3}
              defaultValue={meeting?.description ?? ""}
            />
          </Field>

          <FormGrid>
            <Field label="Início" htmlFor="startsAt" error={errors?.startsAt} required>
              <Input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                defaultValue={meeting ? toLocalInput(meeting.startsAt) : ""}
                required
              />
            </Field>

            <Field
              label="Duração (min)"
              htmlFor="durationMinutes"
              hint="Usada para calcular o término."
              error={errors?.durationMinutes}
            >
              <Input
                id="durationMinutes"
                name="durationMinutes"
                type="number"
                min={15}
                max={720}
                defaultValue={duration}
              />
            </Field>
          </FormGrid>

          <Field label="Local" htmlFor="location" error={errors?.location}>
            <Input
              id="location"
              name="location"
              defaultValue={meeting?.location ?? ""}
              placeholder="Laboratório de Robótica — Bloco B"
            />
          </Field>

          <FormGrid>
            <Field label="Turma" htmlFor="meetingCohort" hint="Vazio vale para todas.">
              <Select id="meetingCohort" name="cohortId" defaultValue={meeting?.cohortId ?? ""}>
                <option value="">Todas as turmas</option>
                {cohorts.map((cohort) => (
                  <option key={cohort.id} value={cohort.id}>
                    {cohort.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Módulo relacionado" htmlFor="meetingModule">
              <Select id="meetingModule" name="moduleId" defaultValue={meeting?.moduleId ?? ""}>
                <option value="">Nenhum</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.code} — {module.title}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <FormGrid>
            <Field
              label="Tolerância de atraso (min)"
              htmlFor="lateAfterMinutes"
              hint="Depois disso a presença é marcada como atraso."
              error={errors?.lateAfterMinutes}
            >
              <Input
                id="lateAfterMinutes"
                name="lateAfterMinutes"
                type="number"
                min={0}
                max={240}
                defaultValue={meeting?.lateAfterMinutes ?? 15}
              />
            </Field>

            <Field label="XP por presença" htmlFor="meetingXp" error={errors?.xpReward}>
              <Input
                id="meetingXp"
                name="xpReward"
                type="number"
                min={0}
                defaultValue={meeting?.xpReward ?? 20}
              />
            </Field>
          </FormGrid>
        </>
      )}
    </FormModal>
  );
}

export function MeetingStatusButton({
  meetingId,
  status,
}: {
  meetingId: string;
  status: string;
}) {
  const open = status === "OPEN";

  return (
    <ActionButton
      action={() => setMeetingStatusAction(meetingId, open ? "CLOSED" : "OPEN")}
      variant={open ? "secondary" : "primary"}
      size="sm"
      confirm={open ? "Encerrar o check-in deste encontro?" : undefined}
    >
      {open ? "Encerrar check-in" : "Abrir check-in"}
    </ActionButton>
  );
}

export function DeleteMeetingButton({ meetingId }: { meetingId: string }) {
  return (
    <ActionButton
      action={() => deleteMeetingAction(meetingId)}
      variant="danger"
      size="sm"
      confirm="Excluir este encontro e todas as presenças registradas?"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

/** Lançamento manual de presença direto na lista da sala. */
export function AttendancePicker({
  meetingId,
  userId,
  current,
}: {
  meetingId: string;
  userId: string;
  current: AttendanceStatus | null;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {ATTENDANCE_STATUSES.map((status) => (
        <ActionButton
          key={status}
          action={() => quickAttendanceAction(meetingId, userId, status)}
          variant={current === status ? "primary" : "ghost"}
          size="sm"
          title={ATTENDANCE_STATUS_LABELS[status]}
        >
          {ATTENDANCE_STATUS_LABELS[status].split(" ")[0]}
        </ActionButton>
      ))}
    </div>
  );
}
