"use server";

import { revalidatePath } from "next/cache";

import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { achievementSchema, announcementSchema, settingsSchema } from "@/lib/validation/platform";
import { grantAchievement, revokeAchievement } from "@/server/services/achievement.service";
import { notifyMany } from "@/server/services/notification.service";
import { updateSettings } from "@/server/services/settings.service";

import { failure, parseForm, success, type FormState } from "./utils";

// ----------------------------------------------------------------- conquistas

export async function saveAchievementAction(
  achievementId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("achievements.manage");

  const parsed = parseForm(achievementSchema, formData);
  if (!parsed.ok) return parsed.state;

  const data = parsed.data;

  const duplicate = await db.achievement.findFirst({
    where: { key: data.key, ...(achievementId ? { id: { not: achievementId } } : {}) },
    select: { id: true },
  });

  if (duplicate) return failure("Já existe uma conquista com essa chave.");

  if (achievementId) {
    await db.achievement.update({ where: { id: achievementId }, data });
  } else {
    await db.achievement.create({ data });
  }

  revalidatePath("/admin/conquistas");
  revalidatePath("/conquistas");

  return success(achievementId ? "Conquista atualizada." : "Conquista criada.");
}

export async function deleteAchievementAction(achievementId: string): Promise<FormState> {
  await requirePermission("achievements.manage");

  await db.achievement.delete({ where: { id: achievementId } });

  revalidatePath("/admin/conquistas");
  revalidatePath("/conquistas");

  return success("Conquista excluída.");
}

export async function grantAchievementAction(
  userId: string,
  achievementId: string,
): Promise<FormState> {
  const admin = await requirePermission("achievements.manage");

  const granted = await grantAchievement(userId, achievementId, admin.id);
  if (!granted) return failure("O participante já possui esta conquista.");

  revalidatePath(`/admin/participantes/${userId}`);

  return success("Conquista concedida.");
}

export async function revokeAchievementAction(
  userId: string,
  achievementId: string,
): Promise<FormState> {
  await requirePermission("achievements.manage");

  await revokeAchievement(userId, achievementId);
  revalidatePath(`/admin/participantes/${userId}`);

  return success("Conquista removida.");
}

// --------------------------------------------------------------------- avisos

export async function saveAnnouncementAction(
  announcementId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requirePermission("announcements.manage");

  const parsed = parseForm(announcementSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { cohortId, teamId, audience, ...data } = parsed.data;

  const payload = {
    ...data,
    audience,
    cohortId: audience === "COHORT" ? cohortId || null : null,
    teamId: audience === "TEAM" ? teamId || null : null,
  };

  if (audience === "COHORT" && !payload.cohortId) {
    return failure("Selecione a turma que receberá o aviso.");
  }

  if (audience === "TEAM" && !payload.teamId) {
    return failure("Selecione a equipe que receberá o aviso.");
  }

  if (announcementId) {
    await db.announcement.update({ where: { id: announcementId }, data: payload });
  } else {
    const announcement = await db.announcement.create({
      data: { ...payload, authorId: admin.id },
    });

    if (announcement.active) {
      const recipients = await db.user.findMany({
        where: {
          role: "PARTICIPANT",
          active: true,
          ...(payload.cohortId ? { cohortId: payload.cohortId } : {}),
          ...(payload.teamId ? { teamMembership: { teamId: payload.teamId } } : {}),
        },
        select: { id: true },
      });

      await notifyMany(
        recipients.map((recipient) => recipient.id),
        {
          title: announcement.title,
          body: "Novo aviso da LARP",
          kind: "INFO",
          link: "/avisos",
        },
      );
    }
  }

  revalidatePath("/admin/avisos");
  revalidatePath("/avisos");
  revalidatePath("/dashboard");

  return success(announcementId ? "Aviso atualizado." : "Aviso publicado.");
}

export async function deleteAnnouncementAction(announcementId: string): Promise<FormState> {
  await requirePermission("announcements.manage");

  await db.announcement.delete({ where: { id: announcementId } });

  revalidatePath("/admin/avisos");
  revalidatePath("/avisos");

  return success("Aviso excluído.");
}

// -------------------------------------------------------------- configurações

export async function saveSettingsAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("settings.manage");

  const parsed = parseForm(settingsSchema, formData);
  if (!parsed.ok) return parsed.state;

  await updateSettings(parsed.data);

  revalidatePath("/admin/configuracoes");
  revalidatePath("/ranking");

  return success("Configurações salvas.");
}
