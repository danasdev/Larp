import "server-only";

import { db } from "@/lib/db";
import { ACTIVE_PARTICIPANT_STATUSES, type ParticipantStatus } from "@/lib/domain/enums";
import { ROLES } from "@/lib/domain/roles";
import { percent } from "@/lib/utils";

import { getApplicationsByUser, overallSkill } from "./application.service";
import { getAttendanceRates } from "./meeting.service";

/**
 * Métricas agregadas do processo seletivo.
 *
 * O progresso por participante usa exatamente a mesma definição de
 * `progress.service.ts` (itens concluídos ÷ itens publicados), mas calculado
 * em poucas consultas agregadas para servir o painel sem custo por usuário.
 */

export type UserProgress = { done: number; total: number; percent: number };

export async function getProgressByUser(): Promise<Map<string, UserProgress>> {
  const [lessons, questions, challenges] = await Promise.all([
    db.lesson.count({ where: { published: true, module: { published: true } } }),
    db.question.count({ where: { published: true, module: { published: true } } }),
    db.challenge.count({ where: { published: true, module: { published: true } } }),
  ]);

  const total = lessons + questions + challenges;

  const [lessonRows, questionRows, submissionRows, memberships] = await Promise.all([
    db.lessonProgress.groupBy({
      by: ["userId"],
      where: { status: "COMPLETED", lesson: { published: true, module: { published: true } } },
      _count: { _all: true },
    }),
    db.questionAttempt.findMany({
      where: { isCorrect: true, question: { published: true, module: { published: true } } },
      distinct: ["userId", "questionId"],
      select: { userId: true },
    }),
    db.challengeSubmission.findMany({
      where: { status: { not: "DRAFT" }, challenge: { published: true } },
      select: { userId: true, teamId: true, challengeId: true },
    }),
    db.teamMember.findMany({ select: { userId: true, teamId: true } }),
  ]);

  const doneByUser = new Map<string, number>();
  const add = (userId: string, amount = 1) =>
    doneByUser.set(userId, (doneByUser.get(userId) ?? 0) + amount);

  for (const row of lessonRows) add(row.userId, row._count._all);
  for (const row of questionRows) add(row.userId);

  // Entregas de equipe contam para todos os integrantes.
  const membersByTeam = new Map<string, string[]>();
  for (const member of memberships) {
    membersByTeam.set(member.teamId, [...(membersByTeam.get(member.teamId) ?? []), member.userId]);
  }

  const creditedChallenges = new Map<string, Set<string>>();
  const credit = (userId: string, challengeId: string) => {
    const set = creditedChallenges.get(userId) ?? new Set<string>();
    set.add(challengeId);
    creditedChallenges.set(userId, set);
  };

  for (const submission of submissionRows) {
    if (submission.teamId) {
      for (const memberId of membersByTeam.get(submission.teamId) ?? []) {
        credit(memberId, submission.challengeId);
      }
    } else {
      credit(submission.userId, submission.challengeId);
    }
  }

  for (const [userId, set] of creditedChallenges) add(userId, set.size);

  const result = new Map<string, UserProgress>();
  for (const [userId, done] of doneByUser) {
    const capped = Math.min(done, total);
    result.set(userId, { done: capped, total, percent: percent(capped, total) });
  }

  return result;
}

export type AdminOverview = {
  participants: { total: number; active: number; byStatus: Record<string, number> };
  teams: { total: number; open: number; withoutMembers: number };
  content: { modules: number; lessons: number; questions: number; challenges: number };
  pending: { submissions: number; evaluations: number };
  progress: { average: number; completedBootcamp: number };
  xp: { total: number; average: number };
};

export async function getAdminOverview(): Promise<AdminOverview> {
  const participantWhere = { role: ROLES.PARTICIPANT };

  const [
    participants,
    statusGroups,
    teamsTotal,
    teamsOpen,
    teamsEmpty,
    modules,
    lessons,
    questions,
    challenges,
    pendingSubmissions,
    xpAggregate,
  ] = await Promise.all([
    db.user.count({ where: participantWhere }),
    db.user.groupBy({ by: ["status"], where: participantWhere, _count: { _all: true } }),
    db.team.count(),
    db.team.count({ where: { status: "OPEN" } }),
    db.team.count({ where: { members: { none: {} } } }),
    db.module.count({ where: { published: true } }),
    db.lesson.count({ where: { published: true, module: { published: true } } }),
    db.question.count({ where: { published: true, module: { published: true } } }),
    db.challenge.count({ where: { published: true } }),
    db.challengeSubmission.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    db.user.aggregate({ where: participantWhere, _sum: { xp: true }, _avg: { xp: true } }),
  ]);

  const byStatus: Record<string, number> = {};
  for (const group of statusGroups) byStatus[group.status] = group._count._all;

  const active = ACTIVE_PARTICIPANT_STATUSES.reduce(
    (total, status) => total + (byStatus[status] ?? 0),
    0,
  );

  // Participantes ativos ainda sem nenhuma avaliação registrada.
  const evaluationsPending = await db.user.count({
    where: {
      ...participantWhere,
      status: { in: ACTIVE_PARTICIPANT_STATUSES as ParticipantStatus[] },
      evaluationsReceived: { none: {} },
    },
  });

  const progressMap = await getProgressByUser();
  const participantIds = await db.user.findMany({
    where: participantWhere,
    select: { id: true },
  });

  const percentages = participantIds.map((user) => progressMap.get(user.id)?.percent ?? 0);
  const averageProgress =
    percentages.length === 0
      ? 0
      : Math.round(percentages.reduce((total, value) => total + value, 0) / percentages.length);

  return {
    participants: { total: participants, active, byStatus },
    teams: { total: teamsTotal, open: teamsOpen, withoutMembers: teamsEmpty },
    content: { modules, lessons, questions, challenges },
    pending: { submissions: pendingSubmissions, evaluations: evaluationsPending },
    progress: {
      average: averageProgress,
      completedBootcamp: percentages.filter((value) => value >= 100).length,
    },
    xp: {
      total: xpAggregate._sum.xp ?? 0,
      average: Math.round(xpAggregate._avg.xp ?? 0),
    },
  };
}

/** Série para o gráfico de distribuição por módulo do painel administrativo. */
export async function getModuleCompletionSeries() {
  const modules = await db.module.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
    select: { id: true, code: true, title: true },
  });

  const totals = await db.moduleProgress.groupBy({
    by: ["moduleId", "status"],
    _count: { _all: true },
  });

  return modules.map((module) => {
    const rows = totals.filter((row) => row.moduleId === module.id);
    const find = (status: string) =>
      rows.find((row) => row.status === status)?._count._all ?? 0;

    return {
      code: module.code,
      title: module.title,
      concluido: find("COMPLETED"),
      emAndamento: find("IN_PROGRESS"),
    };
  });
}

/** Atividade recente de toda a plataforma (feed do painel). */
export async function getRecentActivity(limit = 12) {
  return db.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
  });
}

export type SelectionFilters = {
  cohortId?: string;
  teamId?: string;
  status?: string;
  search?: string;
  /** SUBMITTED | DRAFT | NONE — situação da inscrição. */
  application?: string;
  /** Nível médio mínimo de conhecimento declarado (1..5). */
  minSkill?: number;
  /** Frequência mínima nos encontros (0..100). */
  minAttendance?: number;
  /** WITH_TEAM | WITHOUT_TEAM */
  team?: string;
  /** progress | xp | name | attendance | skill | evaluation */
  sort?: string;
};

/** Tabela consolidada da página "Processo Seletivo". */
export async function getSelectionRows(filters: SelectionFilters = {}) {
  const participants = await db.user.findMany({
    where: {
      role: ROLES.PARTICIPANT,
      ...(filters.cohortId ? { cohortId: filters.cohortId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.teamId ? { teamMembership: { teamId: filters.teamId } } : {}),
      ...(filters.search
        ? {
            OR: [
              { fullName: { contains: filters.search, mode: "insensitive" } },
              { email: { contains: filters.search, mode: "insensitive" } },
              { username: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      fullName: true,
      username: true,
      email: true,
      avatarUrl: true,
      status: true,
      xp: true,
      course: true,
      cohort: { select: { id: true, name: true, shift: true } },
      teamMembership: { select: { team: { select: { id: true, name: true, color: true } } } },
      evaluationsReceived: { select: { average: true } },
      _count: { select: { achievements: true, evaluationsReceived: true } },
    },
  });

  const [progressMap, applications, attendanceRates] = await Promise.all([
    getProgressByUser(),
    getApplicationsByUser(),
    getAttendanceRates(),
  ]);

  const rows = participants.map((participant) => {
    const averages = participant.evaluationsReceived
      .map((entry) => entry.average)
      .filter((value): value is number => value !== null);

    const application = applications.get(participant.id) ?? null;

    return {
      id: participant.id,
      fullName: participant.fullName,
      username: participant.username,
      email: participant.email,
      avatarUrl: participant.avatarUrl,
      status: participant.status,
      xp: participant.xp,
      course: participant.course,
      cohort: participant.cohort,
      team: participant.teamMembership?.team ?? null,
      achievements: participant._count.achievements,
      evaluations: participant._count.evaluationsReceived,
      evaluationAverage:
        averages.length === 0
          ? null
          : Number((averages.reduce((a, b) => a + b, 0) / averages.length).toFixed(1)),
      progress: progressMap.get(participant.id)?.percent ?? 0,
      attendance: attendanceRates.get(participant.id) ?? 0,
      applicationStatus: application?.status ?? null,
      skill: application ? Number(overallSkill(application).toFixed(1)) : null,
      preferredShift: application?.preferredShift ?? null,
      weeklyHours: application?.weeklyHours ?? null,
    };
  });

  // Filtros que dependem de dados agregados, aplicados em memória.
  const filtered = rows.filter((row) => {
    if (filters.application === "NONE" && row.applicationStatus !== null) return false;
    if (
      (filters.application === "SUBMITTED" || filters.application === "DRAFT") &&
      row.applicationStatus !== filters.application
    ) {
      return false;
    }

    if (filters.team === "WITH_TEAM" && !row.team) return false;
    if (filters.team === "WITHOUT_TEAM" && row.team) return false;

    if (filters.minSkill && (row.skill ?? 0) < filters.minSkill) return false;
    if (filters.minAttendance && row.attendance < filters.minAttendance) return false;

    return true;
  });

  const comparators: Record<string, (a: (typeof rows)[number], b: (typeof rows)[number]) => number> =
    {
      name: (a, b) => a.fullName.localeCompare(b.fullName, "pt-BR"),
      progress: (a, b) => b.progress - a.progress,
      xp: (a, b) => b.xp - a.xp,
      attendance: (a, b) => b.attendance - a.attendance,
      skill: (a, b) => (b.skill ?? -1) - (a.skill ?? -1),
      evaluation: (a, b) => (b.evaluationAverage ?? -1) - (a.evaluationAverage ?? -1),
    };

  return filtered.sort(comparators[filters.sort ?? "name"] ?? comparators.name);
}
