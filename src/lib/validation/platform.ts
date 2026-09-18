import { z } from "zod";

import {
  ACHIEVEMENT_CONDITIONS,
  ANNOUNCEMENT_AUDIENCES,
  ATTENDANCE_STATUSES,
  MEETING_STATUSES,
  ANNOUNCEMENT_PRIORITIES,
  ATTACHMENT_TYPES,
  CHALLENGE_SCOPES,
  DIFFICULTIES,
  EVALUATION_CONTEXTS,
  MATERIAL_TYPES,
  PARTICIPANT_STATUSES,
  QUESTION_TYPES,
  RARITIES,
  SHIFTS,
  TEAM_STATUSES,
  UNLOCK_RULES,
} from "@/lib/domain/enums";
import { ROLES } from "@/lib/domain/roles";

import {
  checkbox,
  cuid,
  hexColor,
  numberField,
  optionalDate,
  optionalNumberField,
  optionalText,
  stringList,
} from "./shared";

/** Mantém a união literal do domínio no tipo inferido pelo schema. */
const enumOf = <T extends string>(values: readonly T[], message: string) =>
  z.enum(values as unknown as [T, ...T[]], { message });

// -------------------------------------------------------------------- equipes

export const joinTeamSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/, { message: "O PIN deve conter de 4 a 8 dígitos." }),
});

export const teamSchema = z.object({
  code: z.string().trim().min(1, { message: "Informe o identificador da equipe." }).max(12),
  name: z.string().trim().min(2, { message: "Informe o nome da equipe." }).max(60),
  description: optionalText,
  color: hexColor,
  emblem: optionalText,
  maxMembers: numberField(1, 30),
  cohortId: optionalText,
  pin: z
    .union([z.string().trim().regex(/^\d{4,8}$/, { message: "O PIN deve conter de 4 a 8 dígitos." }), z.literal("")])
    .optional(),
  status: enumOf(TEAM_STATUSES, "Status inválido.").optional(),
});

export const teamPostSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, { message: "Escreva uma mensagem." })
    .max(2000, { message: "Mensagem muito longa." }),
});

// --------------------------------------------------------------------- turmas

export const cohortSchema = z.object({
  code: z.string().trim().min(1, { message: "Informe o código da turma." }).max(12),
  name: z.string().trim().min(2, { message: "Informe o nome da turma." }).max(60),
  shift: enumOf(SHIFTS, "Turno inválido."),
  startTime: optionalText,
  endTime: optionalText,
  description: optionalText,
  active: checkbox,
});

// --------------------------------------------------------------------- trilha

export const moduleSchema = z.object({
  code: z.string().trim().min(1, { message: "Informe o código (ex.: 01)." }).max(8),
  title: z.string().trim().min(3, { message: "Informe o título do módulo." }).max(120),
  summary: optionalText,
  objective: optionalText,
  description: optionalText,
  icon: z.string().trim().min(1).max(40),
  color: hexColor,
  order: numberField(1, 999),
  xpReward: numberField(0, 10_000),
  estimatedMinutes: numberField(0, 10_000),
  unlockRule: enumOf(UNLOCK_RULES, "Regra de liberação inválida."),
  published: checkbox,
});

export const lessonSchema = z.object({
  moduleId: cuid,
  title: z.string().trim().min(3, { message: "Informe o título do conteúdo." }).max(140),
  summary: optionalText,
  content: optionalText,
  order: numberField(0, 999),
  xpReward: numberField(0, 5000),
  estimatedMinutes: numberField(0, 1000),
  published: checkbox,
});

export const materialSchema = z
  .object({
    moduleId: optionalText,
    lessonId: optionalText,
    type: enumOf(MATERIAL_TYPES, "Tipo de material inválido."),
    title: z.string().trim().min(2, { message: "Informe o título do material." }).max(140),
    description: optionalText,
    url: optionalText,
    content: optionalText,
    language: optionalText,
    order: numberField(0, 999),
  })
  .refine((data) => Boolean(data.moduleId ?? data.lessonId), {
    message: "O material precisa pertencer a um módulo ou a um conteúdo.",
    path: ["moduleId"],
  });
// A exigência de "conteúdo, URL ou arquivo" fica na action: só lá dá para
// enxergar o upload junto com os campos de texto.

// ------------------------------------------------------------------- questões

export const questionSchema = z
  .object({
    moduleId: cuid,
    lessonId: optionalText,
    type: enumOf(QUESTION_TYPES, "Tipo de questão inválido."),
    prompt: z.string().trim().min(5, { message: "Escreva o enunciado." }).max(1000),
    explanation: optionalText,
    difficulty: enumOf(DIFFICULTIES, "Dificuldade inválida."),
    xpReward: numberField(0, 1000),
    order: numberField(0, 999),
    published: checkbox,
    // Múltipla escolha
    options: stringList,
    correctOption: optionalNumberField(0, 20),
    // Verdadeiro/falso
    correctBoolean: optionalText,
    // Resposta curta
    acceptedAnswers: optionalText,
  })
  .superRefine((data, ctx) => {
    if (data.type === "MULTIPLE_CHOICE") {
      const filled = data.options.filter(Boolean);

      if (filled.length < 2) {
        ctx.addIssue({
          code: "custom",
          message: "Cadastre ao menos duas alternativas.",
          path: ["options"],
        });
      }

      if (data.correctOption === undefined || data.correctOption >= filled.length) {
        ctx.addIssue({
          code: "custom",
          message: "Selecione a alternativa correta.",
          path: ["correctOption"],
        });
      }
    }

    if (data.type === "TRUE_FALSE" && !["true", "false"].includes(data.correctBoolean ?? "")) {
      ctx.addIssue({
        code: "custom",
        message: "Indique se a afirmação é verdadeira ou falsa.",
        path: ["correctBoolean"],
      });
    }

    if (data.type === "SHORT_ANSWER" && !data.acceptedAnswers) {
      ctx.addIssue({
        code: "custom",
        message: "Informe ao menos uma resposta aceita.",
        path: ["acceptedAnswers"],
      });
    }
  });

export const answerSchema = z.object({
  questionId: cuid,
  optionId: optionalText,
  answerBoolean: optionalText,
  answerText: optionalText,
});

// ------------------------------------------------------------------- desafios

export const challengeSchema = z.object({
  moduleId: optionalText,
  title: z.string().trim().min(3, { message: "Informe o título do desafio." }).max(140),
  description: z.string().trim().min(10, { message: "Descreva o desafio." }).max(4000),
  objective: optionalText,
  instructions: optionalText,
  materialsNeeded: optionalText,
  scope: enumOf(CHALLENGE_SCOPES, "Escopo inválido."),
  difficulty: enumOf(DIFFICULTIES, "Dificuldade inválida."),
  xpReward: numberField(0, 5000),
  dueAt: optionalDate,
  published: checkbox,
  allowResubmission: checkbox,
  criteriaLabels: stringList,
});

export const submissionSchema = z.object({
  challengeId: cuid,
  description: z
    .string()
    .trim()
    .min(10, { message: "Descreva o que você construiu (mínimo 10 caracteres)." })
    .max(5000),
  submit: checkbox,
  attachmentTypes: stringList,
  attachmentTitles: stringList,
  attachmentValues: stringList,
});

export const attachmentTypeSchema = enumOf(ATTACHMENT_TYPES, "Tipo de anexo inválido.");

export const reviewSchema = z.object({
  submissionId: cuid,
  status: z.enum(["APPROVED", "CHANGES_REQUESTED", "UNDER_REVIEW"], {
    message: "Selecione a decisão da avaliação.",
  }),
  feedback: optionalText,
  xpOverride: optionalNumberField(0, 5000),
  criterionIds: stringList,
  criterionScores: stringList,
});

// ------------------------------------------------------------------ avaliação

export const evaluationSchema = z.object({
  userId: cuid,
  context: enumOf(EVALUATION_CONTEXTS, "Contexto inválido."),
  note: optionalText,
  criterionIds: stringList,
  criterionScores: stringList,
});

export const participantNoteSchema = z.object({
  userId: cuid,
  body: z.string().trim().min(3, { message: "Escreva a observação." }).max(2000),
});

// --------------------------------------------------- encontros presenciais

export const meetingSchema = z
  .object({
    title: z.string().trim().min(3, { message: "Informe o título do encontro." }).max(140),
    description: optionalText,
    location: optionalText,
    startsAt: z.preprocess((value) => {
      if (!value || typeof value !== "string") return undefined;
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? undefined : parsed;
    }, z.date({ message: "Informe a data e hora de início." })),
    endsAt: optionalDate,
    durationMinutes: numberField(15, 720),
    lateAfterMinutes: numberField(0, 240),
    xpReward: numberField(0, 1000),
    cohortId: optionalText,
    moduleId: optionalText,
    status: enumOf(MEETING_STATUSES, "Status inválido.").optional(),
  })
  .refine((data) => !data.endsAt || data.endsAt > data.startsAt, {
    message: "O término precisa ser depois do início.",
    path: ["endsAt"],
  });

export const attendanceSchema = z.object({
  meetingId: cuid,
  userId: cuid,
  status: enumOf(ATTENDANCE_STATUSES, "Status de presença inválido."),
  note: optionalText,
});

export const checkInSchema = z.object({
  meetingId: cuid,
  token: z.string().trim().min(1, { message: "Código ausente." }).max(64),
});

// ------------------------------------------------------------------ inscrição

const skillLevel = z.preprocess(
  (value) => (value === "" || value === undefined ? 1 : Number(value)),
  z.number().int().min(1).max(5),
);

export const applicationSchema = z.object({
  course: z.string().trim().min(2, { message: "Informe seu curso." }).max(120),
  period: z.string().trim().min(1, { message: "Informe seu período." }).max(40),
  registration: optionalText,

  preferredShift: z.string().trim().min(1, { message: "Escolha o turno que prefere." }),
  availableDays: stringList,
  weeklyHours: numberField(0, 60),
  scheduleNotes: optionalText,

  programmingLevel: skillLevel,
  electronicsLevel: skillLevel,
  roboticsLevel: skillLevel,
  knownLanguages: stringList,
  knownTools: stringList,

  motivation: z
    .string()
    .trim()
    .min(30, { message: "Conte um pouco mais — pelo menos 30 caracteres." })
    .max(2000),
  interests: stringList,
  expectations: optionalText,

  previousExperience: optionalText,
  hasCompeted: checkbox,

  submit: checkbox,
});

// ------------------------------------------------------------- administração

export const participantUpdateSchema = z.object({
  userId: cuid,
  fullName: z.string().trim().min(3).max(120),
  email: z.email({ message: "Informe um e-mail válido." }).trim().toLowerCase(),
  role: enumOf(Object.values(ROLES), "Papel inválido."),
  status: enumOf(PARTICIPANT_STATUSES, "Status inválido."),
  course: optionalText,
  period: optionalText,
  availability: optionalText,
  cohortId: optionalText,
  active: checkbox,
});

export const xpAdjustSchema = z.object({
  userId: cuid,
  amount: z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : Number(value)),
    z
      .number()
      .int({ message: "Informe um número inteiro." })
      .refine((value) => value !== 0, { message: "Informe um valor diferente de zero." })
      .min(-100_000)
      .max(100_000),
  ),
  description: z.string().trim().min(3, { message: "Explique o motivo do ajuste." }).max(200),
});

export const achievementSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9_-]+$/i, { message: "Use apenas letras, números, hífen ou underline." }),
  name: z.string().trim().min(2, { message: "Informe o nome da conquista." }).max(80),
  description: z.string().trim().min(5, { message: "Descreva a conquista." }).max(300),
  icon: z.string().trim().min(1).max(40),
  rarity: enumOf(RARITIES, "Raridade inválida."),
  xpReward: numberField(0, 5000),
  conditionType: enumOf(ACHIEVEMENT_CONDITIONS, "Condição inválida."),
  conditionValue: numberField(0, 100_000),
  order: numberField(0, 999),
  active: checkbox,
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3, { message: "Informe o título do aviso." }).max(140),
  body: z.string().trim().min(5, { message: "Escreva o conteúdo do aviso." }).max(4000),
  priority: enumOf(ANNOUNCEMENT_PRIORITIES, "Prioridade inválida."),
  audience: enumOf(ANNOUNCEMENT_AUDIENCES, "Público inválido."),
  cohortId: optionalText,
  teamId: optionalText,
  pinned: checkbox,
  active: checkbox,
});

export const settingsSchema = z.object({
  bootcampName: z.string().trim().min(2).max(80),
  rankingEnabled: checkbox,
  rankingVisibleToParticipants: checkbox,
  rankingShowPositions: checkbox,
  registrationOpen: checkbox,
});
