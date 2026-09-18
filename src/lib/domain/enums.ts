/**
 * Constantes de domínio.
 *
 * Substituem os `enum` do Prisma (não suportados no SQLite) e mantêm
 * rótulos em português num único lugar, reutilizados por UI e validação.
 */

function keysOf<T extends Record<string, string>>(labels: T): (keyof T)[] {
  return Object.keys(labels) as (keyof T)[];
}

// ---------------------------------------------------------------- participante

export const PARTICIPANT_STATUS_LABELS = {
  INSCRITO: "Inscrito",
  APROVADO_PENEIRA: "Aprovado na peneira",
  EM_IMERSAO: "Em imersão",
  APROVADO: "Aprovado",
  NAO_APROVADO: "Não aprovado",
  DESLIGADO: "Desligado",
} as const;

export type ParticipantStatus = keyof typeof PARTICIPANT_STATUS_LABELS;
export const PARTICIPANT_STATUSES = keysOf(PARTICIPANT_STATUS_LABELS);

/** Status considerados "em processo" para métricas do processo seletivo. */
export const ACTIVE_PARTICIPANT_STATUSES: ParticipantStatus[] = [
  "APROVADO_PENEIRA",
  "EM_IMERSAO",
  "APROVADO",
];

export const PARTICIPANT_STATUS_TONES: Record<ParticipantStatus, StatusTone> = {
  INSCRITO: "neutral",
  APROVADO_PENEIRA: "info",
  EM_IMERSAO: "gold",
  APROVADO: "success",
  NAO_APROVADO: "danger",
  DESLIGADO: "muted",
};

export type StatusTone = "neutral" | "muted" | "info" | "gold" | "success" | "warning" | "danger";

// ---------------------------------------------------------------------- turmas

export const SHIFT_LABELS = {
  MANHA: "Manhã",
  TARDE: "Tarde",
  NOITE: "Noite",
} as const;

export type Shift = keyof typeof SHIFT_LABELS;
export const SHIFTS = keysOf(SHIFT_LABELS);

// -------------------------------------------------------------------- equipes

export const TEAM_STATUS_LABELS = {
  OPEN: "Aberta",
  LOCKED: "Bloqueada",
  ARCHIVED: "Arquivada",
} as const;

export type TeamStatus = keyof typeof TEAM_STATUS_LABELS;
export const TEAM_STATUSES = keysOf(TEAM_STATUS_LABELS);

export const TEAM_MEMBER_ROLE_LABELS = {
  MEMBER: "Integrante",
  LEADER: "Líder",
} as const;

export type TeamMemberRole = keyof typeof TEAM_MEMBER_ROLE_LABELS;
export const TEAM_MEMBER_ROLES = keysOf(TEAM_MEMBER_ROLE_LABELS);

// --------------------------------------------------------------------- trilha

export const MODULE_STATUS_LABELS = {
  LOCKED: "Bloqueado",
  AVAILABLE: "Disponível",
  IN_PROGRESS: "Em andamento",
  COMPLETED: "Concluído",
} as const;

export type ModuleStatus = keyof typeof MODULE_STATUS_LABELS;
export const MODULE_STATUSES = keysOf(MODULE_STATUS_LABELS);

export const MODULE_STATUS_TONES: Record<ModuleStatus, StatusTone> = {
  LOCKED: "muted",
  AVAILABLE: "info",
  IN_PROGRESS: "gold",
  COMPLETED: "success",
};

export const UNLOCK_RULE_LABELS = {
  SEQUENTIAL: "Sequencial (exige o módulo anterior)",
  OPEN: "Livre (sempre disponível)",
} as const;

export type UnlockRule = keyof typeof UNLOCK_RULE_LABELS;
export const UNLOCK_RULES = keysOf(UNLOCK_RULE_LABELS);

export const LESSON_STATUS_LABELS = {
  IN_PROGRESS: "Em andamento",
  COMPLETED: "Concluída",
} as const;

export type LessonStatus = keyof typeof LESSON_STATUS_LABELS;

// ------------------------------------------------------------------ materiais

export const MATERIAL_TYPE_LABELS = {
  TEXT: "Texto",
  CODE: "Código",
  IMAGE: "Imagem",
  VIDEO: "Vídeo",
  PDF: "PDF",
  LINK: "Link",
  DOC: "Documentação",
  FILE: "Arquivo",
} as const;

export type MaterialType = keyof typeof MATERIAL_TYPE_LABELS;
export const MATERIAL_TYPES = keysOf(MATERIAL_TYPE_LABELS);

// ------------------------------------------------------------------- questões

export const QUESTION_TYPE_LABELS = {
  MULTIPLE_CHOICE: "Múltipla escolha",
  TRUE_FALSE: "Verdadeiro ou falso",
  SHORT_ANSWER: "Resposta curta",
} as const;

export type QuestionType = keyof typeof QUESTION_TYPE_LABELS;
export const QUESTION_TYPES = keysOf(QUESTION_TYPE_LABELS);

export const DIFFICULTY_LABELS = {
  EASY: "Fácil",
  MEDIUM: "Média",
  HARD: "Difícil",
  EXPERT: "Avançada",
} as const;

export type Difficulty = keyof typeof DIFFICULTY_LABELS;
export const DIFFICULTIES = keysOf(DIFFICULTY_LABELS);

export const DIFFICULTY_TONES: Record<Difficulty, StatusTone> = {
  EASY: "success",
  MEDIUM: "info",
  HARD: "warning",
  EXPERT: "danger",
};

// ------------------------------------------------------------------- desafios

export const CHALLENGE_SCOPE_LABELS = {
  INDIVIDUAL: "Individual",
  TEAM: "Equipe",
} as const;

export type ChallengeScope = keyof typeof CHALLENGE_SCOPE_LABELS;
export const CHALLENGE_SCOPES = keysOf(CHALLENGE_SCOPE_LABELS);

export const SUBMISSION_STATUS_LABELS = {
  DRAFT: "Em andamento",
  SUBMITTED: "Enviado",
  UNDER_REVIEW: "Em avaliação",
  CHANGES_REQUESTED: "Correção solicitada",
  APPROVED: "Concluído",
} as const;

export type SubmissionStatus = keyof typeof SUBMISSION_STATUS_LABELS;
export const SUBMISSION_STATUSES = keysOf(SUBMISSION_STATUS_LABELS);

export const SUBMISSION_STATUS_TONES: Record<SubmissionStatus, StatusTone> = {
  DRAFT: "neutral",
  SUBMITTED: "info",
  UNDER_REVIEW: "gold",
  CHANGES_REQUESTED: "warning",
  APPROVED: "success",
};

/** Status exibido ao participante quando ainda não existe entrega. */
export const CHALLENGE_AVAILABLE_LABEL = "Disponível";

export const ATTACHMENT_TYPE_LABELS = {
  LINK: "Link",
  IMAGE: "Imagem",
  VIDEO: "Vídeo",
  FILE: "Arquivo",
  CODE: "Código",
  TEXT: "Texto",
} as const;

export type AttachmentType = keyof typeof ATTACHMENT_TYPE_LABELS;
export const ATTACHMENT_TYPES = keysOf(ATTACHMENT_TYPE_LABELS);

// ------------------------------------------------------------------ avaliação

export const EVALUATION_CONTEXT_LABELS = {
  BOOTCAMP: "Bootcamp",
  SEMANAL: "Semanal",
  CHALLENGE: "Desafio",
  GERAL: "Geral",
} as const;

export type EvaluationContext = keyof typeof EVALUATION_CONTEXT_LABELS;
export const EVALUATION_CONTEXTS = keysOf(EVALUATION_CONTEXT_LABELS);

export const EVALUATION_SCALE = [
  { score: 1, label: "Muito abaixo" },
  { score: 2, label: "Abaixo" },
  { score: 3, label: "Adequado" },
  { score: 4, label: "Bom" },
  { score: 5, label: "Excelente" },
] as const;

// --------------------------------------------------------------- gamificação

export const XP_REASON_LABELS = {
  LESSON: "Conteúdo concluído",
  QUESTION: "Questão respondida",
  CHALLENGE: "Desafio avaliado",
  MODULE: "Módulo concluído",
  ACHIEVEMENT: "Conquista desbloqueada",
  TEAM: "Atividade de equipe",
  MEETING: "Presença em encontro",
  MANUAL: "Ajuste manual",
  ADJUSTMENT: "Correção",
} as const;

export type XPReason = keyof typeof XP_REASON_LABELS;

export const ACHIEVEMENT_CONDITION_LABELS = {
  MANUAL: "Concedida manualmente",
  LESSONS_COMPLETED: "Conteúdos concluídos",
  QUESTIONS_CORRECT: "Questões corretas",
  MODULES_COMPLETED: "Módulos concluídos",
  CHALLENGES_APPROVED: "Desafios aprovados",
  FIRST_SUBMISSION: "Primeira entrega enviada",
  TEAM_JOINED: "Entrou em uma equipe",
  XP_THRESHOLD: "XP acumulado",
} as const;

export type AchievementCondition = keyof typeof ACHIEVEMENT_CONDITION_LABELS;
export const ACHIEVEMENT_CONDITIONS = keysOf(ACHIEVEMENT_CONDITION_LABELS);

export const RARITY_LABELS = {
  COMMON: "Comum",
  RARE: "Rara",
  EPIC: "Épica",
  LEGENDARY: "Lendária",
} as const;

export type Rarity = keyof typeof RARITY_LABELS;
export const RARITIES = keysOf(RARITY_LABELS);

export const RARITY_TONES: Record<Rarity, StatusTone> = {
  COMMON: "neutral",
  RARE: "info",
  EPIC: "gold",
  LEGENDARY: "warning",
};

// ---------------------------------------------------- encontros presenciais

export const MEETING_STATUS_LABELS = {
  SCHEDULED: "Agendado",
  OPEN: "Check-in aberto",
  CLOSED: "Encerrado",
  CANCELLED: "Cancelado",
} as const;

export type MeetingStatus = keyof typeof MEETING_STATUS_LABELS;
export const MEETING_STATUSES = keysOf(MEETING_STATUS_LABELS);

export const MEETING_STATUS_TONES: Record<MeetingStatus, StatusTone> = {
  SCHEDULED: "info",
  OPEN: "success",
  CLOSED: "neutral",
  CANCELLED: "danger",
};

export const ATTENDANCE_STATUS_LABELS = {
  PRESENT: "Presente",
  LATE: "Atrasado",
  JUSTIFIED: "Falta justificada",
  ABSENT: "Ausente",
} as const;

export type AttendanceStatus = keyof typeof ATTENDANCE_STATUS_LABELS;
export const ATTENDANCE_STATUSES = keysOf(ATTENDANCE_STATUS_LABELS);

export const ATTENDANCE_STATUS_TONES: Record<AttendanceStatus, StatusTone> = {
  PRESENT: "success",
  LATE: "warning",
  JUSTIFIED: "info",
  ABSENT: "danger",
};

// ------------------------------------------------------------------ inscrição

export const APPLICATION_STATUS_LABELS = {
  DRAFT: "Não enviada",
  SUBMITTED: "Enviada",
} as const;

export type ApplicationStatus = keyof typeof APPLICATION_STATUS_LABELS;

export const WEEKDAYS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

/** Autoavaliação de conhecimento — a mesma escala nas três áreas. */
export const SKILL_LEVELS = [
  { level: 1, label: "Nunca tive contato" },
  { level: 2, label: "Já vi, mas nunca pratiquei" },
  { level: 3, label: "Já fiz algo simples" },
  { level: 4, label: "Consigo resolver sozinho" },
  { level: 5, label: "Tenho bastante experiência" },
] as const;

export const PROGRAMMING_LANGUAGES = [
  "Nenhuma ainda",
  "Python",
  "C / C++",
  "Java",
  "JavaScript",
  "Arduino (C++)",
  "Scratch / blocos",
  "Outra",
] as const;

export const KNOWN_TOOLS = [
  "Arduino",
  "Raspberry Pi",
  "Protoboard",
  "Multímetro",
  "Ferro de solda",
  "Impressora 3D",
  "Git / GitHub",
  "CAD (Fusion, SolidWorks…)",
] as const;

// ------------------------------------------------------------- comunicação

export const NOTIFICATION_KIND_LABELS = {
  INFO: "Informação",
  CHALLENGE: "Desafio",
  EVALUATION: "Avaliação",
  TEAM: "Equipe",
  ACHIEVEMENT: "Conquista",
  MATERIAL: "Material",
  DEADLINE: "Prazo",
  XP: "XP",
} as const;

export type NotificationKind = keyof typeof NOTIFICATION_KIND_LABELS;

export const ANNOUNCEMENT_PRIORITY_LABELS = {
  NORMAL: "Normal",
  IMPORTANT: "Importante",
  URGENT: "Urgente",
} as const;

export type AnnouncementPriority = keyof typeof ANNOUNCEMENT_PRIORITY_LABELS;
export const ANNOUNCEMENT_PRIORITIES = keysOf(ANNOUNCEMENT_PRIORITY_LABELS);

export const ANNOUNCEMENT_PRIORITY_TONES: Record<AnnouncementPriority, StatusTone> = {
  NORMAL: "neutral",
  IMPORTANT: "gold",
  URGENT: "danger",
};

export const ANNOUNCEMENT_AUDIENCE_LABELS = {
  ALL: "Todos",
  COHORT: "Turma específica",
  TEAM: "Equipe específica",
} as const;

export type AnnouncementAudience = keyof typeof ANNOUNCEMENT_AUDIENCE_LABELS;
export const ANNOUNCEMENT_AUDIENCES = keysOf(ANNOUNCEMENT_AUDIENCE_LABELS);
