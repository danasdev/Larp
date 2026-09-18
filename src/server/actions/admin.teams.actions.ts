"use server";

import { revalidatePath } from "next/cache";

import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { teamSchema } from "@/lib/validation/platform";
import {
  assignMember,
  createTeam,
  regenerateTeamPin,
  removeMember,
} from "@/server/services/team.service";

import { failure, parseForm, success, type FormState } from "./utils";

/**
 * O PIN em texto puro só existe no instante da criação/regeneração.
 * Ele volta em `data.pin` para ser exibido uma única vez ao administrador —
 * depois disso, só é possível gerar um novo.
 */
export async function createTeamAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("teams.manage");

  const parsed = parseForm(teamSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { pin, cohortId, ...data } = parsed.data;

  const result = await createTeam({
    ...data,
    cohortId: cohortId || null,
    pin: pin || undefined,
  });

  if (!result.ok) return failure(result.error);

  revalidatePath("/admin/equipes");

  return {
    status: "success",
    message: `Equipe criada. PIN: ${result.data.pin}`,
    data: { pin: result.data.pin, teamId: result.data.teamId },
  };
}

export async function updateTeamAction(
  teamId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("teams.manage");

  const parsed = parseForm(teamSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { pin: _pin, cohortId, code, ...data } = parsed.data;

  const duplicate = await db.team.findFirst({
    where: { code, id: { not: teamId } },
    select: { id: true },
  });

  if (duplicate) return failure("Já existe uma equipe com esse identificador.");

  await db.team.update({
    where: { id: teamId },
    data: { ...data, code, cohortId: cohortId || null },
  });

  revalidatePath("/admin/equipes");
  revalidatePath(`/admin/equipes/${teamId}`);

  return success("Equipe atualizada.");
}

export async function regeneratePinAction(
  teamId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("teams.manage");

  const custom = String(formData.get("pin") ?? "").trim();

  if (custom && !/^\d{4,8}$/.test(custom)) {
    return failure("O PIN deve conter de 4 a 8 dígitos.");
  }

  const result = await regenerateTeamPin(teamId, custom || undefined);
  if (!result.ok) return failure(result.error);

  revalidatePath(`/admin/equipes/${teamId}`);

  return {
    status: "success",
    message: `Novo PIN gerado: ${result.data.pin}`,
    data: { pin: result.data.pin },
  };
}

export async function deleteTeamAction(teamId: string): Promise<FormState> {
  await requirePermission("teams.manage");

  await db.team.delete({ where: { id: teamId } });
  revalidatePath("/admin/equipes");

  return success("Equipe excluída.");
}

export async function setTeamStatusAction(teamId: string, status: string): Promise<FormState> {
  await requirePermission("teams.manage");

  if (!["OPEN", "LOCKED", "ARCHIVED"].includes(status)) {
    return failure("Status inválido.");
  }

  await db.team.update({ where: { id: teamId }, data: { status } });

  revalidatePath("/admin/equipes");
  revalidatePath(`/admin/equipes/${teamId}`);

  return success(status === "LOCKED" ? "Entrada bloqueada." : "Status atualizado.");
}

export async function removeMemberAction(teamId: string, userId: string): Promise<FormState> {
  const admin = await requirePermission("teams.manage");

  const result = await removeMember(teamId, userId, admin.id);
  if (!result.ok) return failure(result.error);

  revalidatePath(`/admin/equipes/${teamId}`);
  revalidatePath("/admin/equipes");

  return success("Integrante removido.");
}

export async function assignMemberAction(
  teamId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requirePermission("teams.manage");

  const userId = String(formData.get("userId") ?? "");
  if (!userId) return failure("Selecione um participante.");

  const result = await assignMember(teamId, userId, admin.id);
  if (!result.ok) return failure(result.error);

  revalidatePath(`/admin/equipes/${teamId}`);
  revalidatePath("/admin/equipes");

  return success("Participante adicionado à equipe.");
}
