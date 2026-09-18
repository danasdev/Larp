/**
 * Papéis e permissões (RBAC).
 *
 * As permissões são declaradas num mapa: adicionar um papel novo
 * (coordenador, mentor, avaliador, veterano) é alterar este arquivo,
 * sem migration e sem tocar nas telas.
 */

export const ROLES = {
  PARTICIPANT: "PARTICIPANT",
  VETERAN: "VETERAN",
  MENTOR: "MENTOR",
  EVALUATOR: "EVALUATOR",
  COORDINATOR: "COORDINATOR",
  ADMIN: "ADMIN",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  PARTICIPANT: "Participante",
  VETERAN: "Membro veterano",
  MENTOR: "Mentor",
  EVALUATOR: "Avaliador",
  COORDINATOR: "Coordenador",
  ADMIN: "Administrador",
};

export const PERMISSIONS = [
  "admin.access",
  "participants.view",
  "participants.manage",
  "teams.view",
  "teams.manage",
  "cohorts.manage",
  "content.manage",
  "challenges.review",
  "evaluations.view",
  "evaluations.manage",
  "achievements.manage",
  "announcements.manage",
  "xp.adjust",
  "settings.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** `"*"` concede todas as permissões. */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[] | "*"> = {
  ADMIN: "*",
  COORDINATOR: [
    "admin.access",
    "participants.view",
    "participants.manage",
    "teams.view",
    "teams.manage",
    "cohorts.manage",
    "content.manage",
    "challenges.review",
    "evaluations.view",
    "evaluations.manage",
    "achievements.manage",
    "announcements.manage",
    "xp.adjust",
  ],
  EVALUATOR: [
    "admin.access",
    "participants.view",
    "teams.view",
    "challenges.review",
    "evaluations.view",
    "evaluations.manage",
  ],
  MENTOR: [
    "admin.access",
    "participants.view",
    "teams.view",
    "challenges.review",
    "evaluations.view",
  ],
  VETERAN: [],
  PARTICIPANT: [],
};

export function isRole(value: string): value is Role {
  return Object.hasOwn(ROLES, value);
}

export function hasPermission(role: string, permission: Permission): boolean {
  if (!isRole(role)) return false;

  const granted = ROLE_PERMISSIONS[role];
  return granted === "*" || granted.includes(permission);
}

export function hasAnyPermission(role: string, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

/** Papéis que enxergam a área administrativa (`/admin`). */
export function canAccessAdmin(role: string): boolean {
  return hasPermission(role, "admin.access");
}

/** Papéis que participam da trilha e contam para o processo seletivo. */
export function isParticipantRole(role: string): boolean {
  return role === ROLES.PARTICIPANT;
}
