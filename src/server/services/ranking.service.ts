import "server-only";

import { db } from "@/lib/db";
import { ACTIVE_PARTICIPANT_STATUSES } from "@/lib/domain/enums";
import { ROLES } from "@/lib/domain/roles";

import { getProgressByUser } from "./stats.service";

/**
 * Ranking.
 *
 * Intencionalmente exibe evolução ao lado da pontuação: a ideia é reconhecer
 * participação, não montar um pódio hostil. A visibilidade é configurável
 * pelo administrador (ver `settings.service.ts`).
 */

export type RankingEntry = {
  position: number;
  userId: string;
  fullName: string;
  username: string;
  avatarUrl: string | null;
  xp: number;
  progress: number;
  achievements: number;
  challengesApproved: number;
  team: { id: string; name: string; color: string } | null;
  cohortName: string | null;
};

export async function getIndividualRanking(limit = 100): Promise<RankingEntry[]> {
  const participants = await db.user.findMany({
    where: {
      role: ROLES.PARTICIPANT,
      active: true,
      status: { in: [...ACTIVE_PARTICIPANT_STATUSES] },
    },
    orderBy: [{ xp: "desc" }, { fullName: "asc" }],
    take: limit,
    select: {
      id: true,
      fullName: true,
      username: true,
      avatarUrl: true,
      xp: true,
      cohort: { select: { name: true } },
      teamMembership: { select: { team: { select: { id: true, name: true, color: true } } } },
      _count: { select: { achievements: true } },
    },
  });

  const approved = await db.challengeSubmission.groupBy({
    by: ["userId"],
    where: { status: "APPROVED" },
    _count: { _all: true },
  });

  const approvedMap = new Map(approved.map((entry) => [entry.userId, entry._count._all]));
  const progressMap = await getProgressByUser();

  return participants.map((participant, index) => ({
    position: index + 1,
    userId: participant.id,
    fullName: participant.fullName,
    username: participant.username,
    avatarUrl: participant.avatarUrl,
    xp: participant.xp,
    progress: progressMap.get(participant.id)?.percent ?? 0,
    achievements: participant._count.achievements,
    challengesApproved: approvedMap.get(participant.id) ?? 0,
    team: participant.teamMembership?.team ?? null,
    cohortName: participant.cohort?.name ?? null,
  }));
}

/** Posição de um participante específico, mesmo fora do top exibido. */
export async function getUserRankPosition(userId: string): Promise<number | null> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { xp: true } });
  if (!user) return null;

  const ahead = await db.user.count({
    where: {
      role: ROLES.PARTICIPANT,
      active: true,
      status: { in: [...ACTIVE_PARTICIPANT_STATUSES] },
      xp: { gt: user.xp },
    },
  });

  return ahead + 1;
}
