import "server-only";

import { db } from "@/lib/db";

/** Avisos da LARP visíveis ao participante, respeitando o público-alvo. */
export async function getAnnouncementsForUser(
  userId: string,
  options: { limit?: number } = {},
) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { cohortId: true, teamMembership: { select: { teamId: true } } },
  });

  const teamId = user?.teamMembership?.teamId ?? null;

  return db.announcement.findMany({
    where: {
      active: true,
      publishedAt: { lte: new Date() },
      OR: [
        { audience: "ALL" },
        ...(user?.cohortId ? [{ audience: "COHORT", cohortId: user.cohortId }] : []),
        ...(teamId ? [{ audience: "TEAM", teamId }] : []),
      ],
    },
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    take: options.limit,
    include: { author: { select: { fullName: true } } },
  });
}

export async function getAllAnnouncements() {
  return db.announcement.findMany({
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    include: {
      author: { select: { fullName: true } },
      team: { select: { name: true } },
    },
  });
}
