import "server-only";

import { generatePin, hashPin, verifyPin } from "@/lib/auth/password";
import { pinLookupHash } from "@/lib/auth/pin";
import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";

import { evaluateAchievements } from "./achievement.service";
import { logActivity } from "./activity.service";
import { notify } from "./notification.service";
import {
  blockedMessage,
  checkRateLimit,
  clearRateLimit,
  registerFailure,
  TEAM_PIN_POLICY,
} from "./rate-limit.service";
import type { ActionResult } from "./types";
import { actionError, actionOk } from "./types";

/**
 * Equipes.
 *
 * Regra central: equipes são criadas pela organização e o participante
 * só entra informando o PIN. A restrição de "uma equipe por pessoa" é
 * garantida no banco (`TeamMember.userId` é único), não apenas em código.
 */

export type JoinTeamResult = { teamName: string; teamId: string };

export async function joinTeamByPin(
  userId: string,
  pin: string,
): Promise<ActionResult<JoinTeamResult>> {
  const existing = await db.teamMember.findUnique({
    where: { userId },
    include: { team: { select: { name: true } } },
  });

  if (existing) {
    return actionError(
      `Você já faz parte de uma equipe (${existing.team.name}). Fale com a organização para trocar.`,
    );
  }

  // Um PIN de 6 dígitos tem só 1 milhão de combinações: sem limite de
  // tentativas, um script acharia em minutos.
  const rateKey = `team-pin:${userId}`;
  const guard = await checkRateLimit(rateKey);

  if (!guard.allowed) {
    return actionError(blockedMessage(guard.retryAfterSeconds));
  }

  const normalized = pin.replace(/\D/g, "");
  const team = await db.team.findUnique({ where: { pinLookup: pinLookupHash(normalized) } });

  // A verificação bcrypt confirma o PIN mesmo tendo encontrado pelo índice.
  if (!team || !(await verifyPin(normalized, team.pinHash))) {
    const attempt = await registerFailure(rateKey, TEAM_PIN_POLICY);

    return actionError(
      attempt.allowed ? "PIN inválido." : blockedMessage(attempt.retryAfterSeconds),
    );
  }

  await clearRateLimit(rateKey);

  if (team.status !== "OPEN") {
    return actionError("Esta equipe não está aceitando novos integrantes no momento.");
  }

  const memberCount = await db.teamMember.count({ where: { teamId: team.id } });
  if (memberCount >= team.maxMembers) {
    return actionError("Esta equipe já atingiu o número máximo de integrantes.");
  }

  try {
    await db.teamMember.create({ data: { teamId: team.id, userId, role: "MEMBER" } });
  } catch {
    return actionError("Não foi possível entrar na equipe. Tente novamente.");
  }

  await Promise.all([
    logActivity({
      userId,
      type: ACTIVITY_TYPES.TEAM_JOINED,
      message: `Entrou na equipe ${team.name}`,
      metadata: { teamId: team.id },
    }),
    notify({
      userId,
      title: `Você entrou na equipe ${team.name}`,
      body: "Acesse a área da equipe para ver integrantes, tarefas e desafios.",
      kind: "TEAM",
      link: "/equipe",
    }),
  ]);

  await evaluateAchievements(userId);

  return actionOk(
    { teamId: team.id, teamName: team.name },
    `Você entrou na equipe ${team.name}.`,
  );
}

type CreateTeamInput = {
  code: string;
  name: string;
  description?: string | null;
  color: string;
  emblem?: string | null;
  maxMembers: number;
  cohortId?: string | null;
  pin?: string;
};

/** Cria a equipe e devolve o PIN em texto puro — exibido uma única vez. */
export async function createTeam(
  input: CreateTeamInput,
): Promise<ActionResult<{ teamId: string; pin: string }>> {
  const pin = input.pin?.replace(/\D/g, "") || generatePin();

  if (pin.length < 4) {
    return actionError("O PIN precisa ter ao menos 4 dígitos.");
  }

  const lookup = pinLookupHash(pin);
  const duplicate = await db.team.findUnique({ where: { pinLookup: lookup } });

  if (duplicate) {
    return actionError("Este PIN já está em uso por outra equipe. Escolha outro.");
  }

  const codeTaken = await db.team.findUnique({ where: { code: input.code } });
  if (codeTaken) {
    return actionError("Já existe uma equipe com esse identificador.");
  }

  const team = await db.team.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      color: input.color,
      emblem: input.emblem ?? null,
      maxMembers: input.maxMembers,
      cohortId: input.cohortId ?? null,
      pinHash: await hashPin(pin),
      pinLookup: lookup,
    },
  });

  return actionOk({ teamId: team.id, pin });
}

/** Gera um novo PIN. O valor retornado é a única chance de vê-lo. */
export async function regenerateTeamPin(
  teamId: string,
  customPin?: string,
): Promise<ActionResult<{ pin: string }>> {
  const pin = customPin?.replace(/\D/g, "") || generatePin();

  if (pin.length < 4) {
    return actionError("O PIN precisa ter ao menos 4 dígitos.");
  }

  const lookup = pinLookupHash(pin);
  const duplicate = await db.team.findUnique({ where: { pinLookup: lookup } });

  if (duplicate && duplicate.id !== teamId) {
    return actionError("Este PIN já está em uso por outra equipe. Escolha outro.");
  }

  await db.team.update({
    where: { id: teamId },
    data: { pinHash: await hashPin(pin), pinLookup: lookup, pinUpdatedAt: new Date() },
  });

  return actionOk({ pin });
}

export async function removeMember(
  teamId: string,
  userId: string,
  actorId: string,
): Promise<ActionResult<void>> {
  const membership = await db.teamMember.findUnique({
    where: { userId },
    include: { team: { select: { id: true, name: true } } },
  });

  if (!membership || membership.teamId !== teamId) {
    return actionError("Este participante não está nesta equipe.");
  }

  await db.teamMember.delete({ where: { userId } });

  await logActivity({
    userId,
    type: ACTIVITY_TYPES.TEAM_LEFT,
    message: `Removido da equipe ${membership.team.name}`,
    metadata: { teamId, actorId },
  });

  await notify({
    userId,
    title: "Você saiu da equipe",
    body: `A organização removeu você da equipe ${membership.team.name}.`,
    kind: "TEAM",
  });

  return actionOk();
}

/** Move o participante para outra equipe (ou o coloca em uma, se não tinha). */
export async function assignMember(
  teamId: string,
  userId: string,
  actorId: string,
): Promise<ActionResult<void>> {
  const [team, user, current] = await Promise.all([
    db.team.findUnique({ where: { id: teamId }, include: { _count: { select: { members: true } } } }),
    db.user.findUnique({ where: { id: userId }, select: { id: true, fullName: true } }),
    db.teamMember.findUnique({ where: { userId }, include: { team: { select: { name: true } } } }),
  ]);

  if (!team) return actionError("Equipe não encontrada.");
  if (!user) return actionError("Participante não encontrado.");

  if (current?.teamId === teamId) {
    return actionError("O participante já está nesta equipe.");
  }

  if (team._count.members >= team.maxMembers) {
    return actionError("Esta equipe já atingiu o número máximo de integrantes.");
  }

  await db.$transaction(async (tx) => {
    if (current) {
      await tx.teamMember.delete({ where: { userId } });
    }
    await tx.teamMember.create({ data: { teamId, userId, role: "MEMBER" } });
  });

  await logActivity({
    userId,
    type: current ? ACTIVITY_TYPES.TEAM_TRANSFERRED : ACTIVITY_TYPES.TEAM_JOINED,
    message: current
      ? `Transferido de ${current.team.name} para ${team.name}`
      : `Adicionado à equipe ${team.name}`,
    metadata: { teamId, from: current?.teamId ?? null, actorId },
  });

  await notify({
    userId,
    title: `Você agora faz parte da equipe ${team.name}`,
    kind: "TEAM",
    link: "/equipe",
  });

  await evaluateAchievements(userId);

  return actionOk();
}

/** Página da equipe: integrantes, XP somado, desafios e mural. */
export async function getTeamOverview(teamId: string) {
  const team = await db.team.findUnique({
    where: { id: teamId },
    include: {
      cohort: { select: { id: true, name: true, shift: true } },
      members: {
        orderBy: { joinedAt: "asc" },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              avatarUrl: true,
              course: true,
              xp: true,
              status: true,
            },
          },
        },
      },
      posts: {
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: 20,
        include: { author: { select: { fullName: true, avatarUrl: true } } },
      },
    },
  });

  if (!team) return null;

  const submissions = await db.challengeSubmission.findMany({
    where: { teamId },
    include: {
      challenge: { select: { id: true, title: true, slug: true, xpReward: true, dueAt: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const totalXp = team.members.reduce((sum, member) => sum + member.user.xp, 0);
  const approved = submissions.filter((entry) => entry.status === "APPROVED").length;

  return { team, submissions, totalXp, approvedChallenges: approved };
}

/** Ranking de equipes por XP somado dos integrantes. */
export async function getTeamRanking() {
  const teams = await db.team.findMany({
    where: { status: { not: "ARCHIVED" } },
    include: {
      members: { select: { user: { select: { xp: true } } } },
      _count: { select: { members: true } },
      cohort: { select: { name: true } },
    },
  });

  const approvedByTeam = await db.challengeSubmission.groupBy({
    by: ["teamId"],
    where: { status: "APPROVED", teamId: { not: null } },
    _count: { _all: true },
  });

  const approvedMap = new Map(
    approvedByTeam.map((entry) => [entry.teamId as string, entry._count._all]),
  );

  return teams
    .map((team) => ({
      id: team.id,
      code: team.code,
      name: team.name,
      color: team.color,
      emblem: team.emblem,
      cohortName: team.cohort?.name ?? null,
      memberCount: team._count.members,
      xp: team.members.reduce((sum, member) => sum + member.user.xp, 0),
      challengesApproved: approvedMap.get(team.id) ?? 0,
    }))
    .sort((a, b) => b.xp - a.xp || b.challengesApproved - a.challengesApproved)
    .map((team, index) => ({ ...team, position: index + 1 }));
}
