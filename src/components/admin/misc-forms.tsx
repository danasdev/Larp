"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState, type ReactNode } from "react";

import { FormModal, type FieldErrors } from "@/components/admin/form-modal";
import { ActionButton } from "@/components/ui/action-button";
import { Card, CardBody } from "@/components/ui/card";
import { FormFeedback } from "@/components/ui/feedback";
import { Checkbox, Field, FormGrid, Input, Select, Textarea, Toggle } from "@/components/ui/form";
import { ICON_KEYS } from "@/components/ui/icon";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  ACHIEVEMENT_CONDITIONS,
  ACHIEVEMENT_CONDITION_LABELS,
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_AUDIENCE_LABELS,
  ANNOUNCEMENT_PRIORITIES,
  ANNOUNCEMENT_PRIORITY_LABELS,
  RARITIES,
  RARITY_LABELS,
} from "@/lib/domain/enums";
import { IDLE } from "@/lib/form-state";
import {
  deleteAchievementAction,
  deleteAnnouncementAction,
  grantAchievementAction,
  revokeAchievementAction,
  saveAchievementAction,
  saveAnnouncementAction,
  saveSettingsAction,
} from "@/server/actions/admin.misc.actions";

// ----------------------------------------------------------------- conquistas

export type AchievementValues = {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  rarity: string;
  xpReward: number;
  conditionType: string;
  conditionValue: number;
  order: number;
  active: boolean;
};

export function AchievementFormModal({
  trigger,
  achievement,
}: {
  trigger: ReactNode;
  achievement?: AchievementValues;
}) {
  const [condition, setCondition] = useState(achievement?.conditionType ?? "MANUAL");

  return (
    <FormModal
      trigger={trigger}
      title={achievement ? "Editar conquista" : "Nova conquista"}
      description="Conquistas automáticas são verificadas a cada avanço do participante."
      action={saveAchievementAction.bind(null, achievement?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <FormGrid>
            <Field
              label="Chave"
              htmlFor="achievementKey"
              hint="Identificador único, ex.: primeiro-circuito"
              error={errors?.key}
              required
            >
              <Input
                id="achievementKey"
                name="key"
                defaultValue={achievement?.key ?? ""}
                required
              />
            </Field>

            <Field label="Nome" htmlFor="achievementName" error={errors?.name} required>
              <Input
                id="achievementName"
                name="name"
                defaultValue={achievement?.name ?? ""}
                placeholder="Primeiro Circuito"
                required
              />
            </Field>
          </FormGrid>

          <Field
            label="Descrição"
            htmlFor="achievementDescription"
            error={errors?.description}
            required
          >
            <Textarea
              id="achievementDescription"
              name="description"
              rows={2}
              defaultValue={achievement?.description ?? ""}
              required
            />
          </Field>

          <FormGrid>
            <Field label="Ícone" htmlFor="achievementIcon">
              <Select id="achievementIcon" name="icon" defaultValue={achievement?.icon ?? "award"}>
                {ICON_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Raridade" htmlFor="rarity">
              <Select id="rarity" name="rarity" defaultValue={achievement?.rarity ?? "COMMON"}>
                {RARITIES.map((rarity) => (
                  <option key={rarity} value={rarity}>
                    {RARITY_LABELS[rarity]}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <Field label="Condição" htmlFor="conditionType" error={errors?.conditionType}>
            <Select
              id="conditionType"
              name="conditionType"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
            >
              {ACHIEVEMENT_CONDITIONS.map((option) => (
                <option key={option} value={option}>
                  {ACHIEVEMENT_CONDITION_LABELS[option]}
                </option>
              ))}
            </Select>
          </Field>

          <FormGrid className="sm:grid-cols-3">
            <Field
              label="Valor da condição"
              htmlFor="conditionValue"
              hint={condition === "MANUAL" ? "Não usado" : "Quantidade necessária"}
            >
              <Input
                id="conditionValue"
                name="conditionValue"
                type="number"
                min={0}
                defaultValue={achievement?.conditionValue ?? 1}
                disabled={condition === "MANUAL" || condition === "TEAM_JOINED"}
              />
            </Field>

            <Field label="XP de recompensa" htmlFor="achievementXp">
              <Input
                id="achievementXp"
                name="xpReward"
                type="number"
                min={0}
                defaultValue={achievement?.xpReward ?? 0}
              />
            </Field>

            <Field label="Ordem" htmlFor="achievementOrder">
              <Input
                id="achievementOrder"
                name="order"
                type="number"
                min={0}
                defaultValue={achievement?.order ?? 0}
              />
            </Field>
          </FormGrid>

          <Checkbox name="active" label="Ativa" defaultChecked={achievement?.active ?? true} />
        </>
      )}
    </FormModal>
  );
}

export function DeleteAchievementButton({ achievementId }: { achievementId: string }) {
  return (
    <ActionButton
      action={() => deleteAchievementAction(achievementId)}
      variant="danger"
      size="sm"
      confirm="Excluir esta conquista? Ela será removida de quem já a possui."
    >
      <Trash2 className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

export function ToggleAchievementButton({
  userId,
  achievementId,
  unlocked,
}: {
  userId: string;
  achievementId: string;
  unlocked: boolean;
}) {
  return (
    <ActionButton
      action={() =>
        unlocked
          ? revokeAchievementAction(userId, achievementId)
          : grantAchievementAction(userId, achievementId)
      }
      variant={unlocked ? "secondary" : "outline"}
      size="sm"
    >
      {unlocked ? "Remover" : "Conceder"}
    </ActionButton>
  );
}

// --------------------------------------------------------------------- avisos

export type AnnouncementValues = {
  id: string;
  title: string;
  body: string;
  priority: string;
  audience: string;
  cohortId: string | null;
  teamId: string | null;
  pinned: boolean;
  active: boolean;
};

export function AnnouncementFormModal({
  trigger,
  announcement,
  cohorts,
  teams,
}: {
  trigger: ReactNode;
  announcement?: AnnouncementValues;
  cohorts: { id: string; name: string }[];
  teams: { id: string; name: string }[];
}) {
  const [audience, setAudience] = useState(announcement?.audience ?? "ALL");

  return (
    <FormModal
      trigger={trigger}
      title={announcement ? "Editar aviso" : "Novo aviso"}
      description="Avisos aparecem na dashboard e geram notificação ao serem publicados."
      action={saveAnnouncementAction.bind(null, announcement?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <Field label="Título" htmlFor="announcementTitle" error={errors?.title} required>
            <Input
              id="announcementTitle"
              name="title"
              defaultValue={announcement?.title ?? ""}
              required
            />
          </Field>

          <Field label="Conteúdo" htmlFor="announcementBody" error={errors?.body} required>
            <Textarea
              id="announcementBody"
              name="body"
              rows={6}
              defaultValue={announcement?.body ?? ""}
              required
            />
          </Field>

          <FormGrid>
            <Field label="Prioridade" htmlFor="priority">
              <Select
                id="priority"
                name="priority"
                defaultValue={announcement?.priority ?? "NORMAL"}
              >
                {ANNOUNCEMENT_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {ANNOUNCEMENT_PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Público" htmlFor="audience">
              <Select
                id="audience"
                name="audience"
                value={audience}
                onChange={(event) => setAudience(event.target.value)}
              >
                {ANNOUNCEMENT_AUDIENCES.map((option) => (
                  <option key={option} value={option}>
                    {ANNOUNCEMENT_AUDIENCE_LABELS[option]}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          {audience === "COHORT" && (
            <Field label="Turma" htmlFor="announcementCohort" required>
              <Select
                id="announcementCohort"
                name="cohortId"
                defaultValue={announcement?.cohortId ?? ""}
                required
              >
                <option value="">Selecione</option>
                {cohorts.map((cohort) => (
                  <option key={cohort.id} value={cohort.id}>
                    {cohort.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          {audience === "TEAM" && (
            <Field label="Equipe" htmlFor="announcementTeam" required>
              <Select
                id="announcementTeam"
                name="teamId"
                defaultValue={announcement?.teamId ?? ""}
                required
              >
                <option value="">Selecione</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="space-y-2">
            <Checkbox name="pinned" label="Fixar no topo" defaultChecked={announcement?.pinned ?? false} />
            <Checkbox name="active" label="Ativo" defaultChecked={announcement?.active ?? true} />
          </div>
        </>
      )}
    </FormModal>
  );
}

export function DeleteAnnouncementButton({ announcementId }: { announcementId: string }) {
  return (
    <ActionButton
      action={() => deleteAnnouncementAction(announcementId)}
      variant="danger"
      size="sm"
      confirm="Excluir este aviso?"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

// -------------------------------------------------------------- configurações

export function SettingsForm({
  settings,
}: {
  settings: {
    bootcampName: string;
    rankingEnabled: boolean;
    rankingVisibleToParticipants: boolean;
    rankingShowPositions: boolean;
    registrationOpen: boolean;
  };
}) {
  const [state, formAction] = useActionState(saveSettingsAction, IDLE);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-5">
          <FormFeedback state={state} />

          <Field label="Nome do bootcamp" htmlFor="bootcampName" error={errors?.bootcampName}>
            <Input id="bootcampName" name="bootcampName" defaultValue={settings.bootcampName} />
          </Field>

          <div className="space-y-2">
            <p className="label-tech">Inscrições</p>
            <Toggle
              name="registrationOpen"
              label="Permitir novos cadastros"
              description="Desligado, a página de cadastro fica indisponível."
              defaultChecked={settings.registrationOpen}
            />
          </div>

          <div className="space-y-2">
            <p className="label-tech">Ranking</p>

            <Toggle
              name="rankingEnabled"
              label="Ranking ativo"
              description="Desliga o cálculo e a exibição do ranking."
              defaultChecked={settings.rankingEnabled}
            />

            <Toggle
              name="rankingVisibleToParticipants"
              label="Visível para participantes"
              description="Desligado, apenas a organização enxerga as posições."
              defaultChecked={settings.rankingVisibleToParticipants}
            />

            <Toggle
              name="rankingShowPositions"
              label="Mostrar posições numeradas"
              description="Desligado, o ranking mostra apenas XP e evolução — sem pódio."
              defaultChecked={settings.rankingShowPositions}
            />
          </div>

          <SubmitButton pendingLabel="Salvando…">Salvar configurações</SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
