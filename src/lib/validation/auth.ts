import { z } from "zod";

import { optionalText, stringList } from "./shared";

const password = z
  .string()
  .min(8, { message: "A senha precisa ter ao menos 8 caracteres." })
  .max(72, { message: "A senha é muito longa." });

const username = z
  .string()
  .trim()
  .min(3, { message: "O nome de usuário precisa ter ao menos 3 caracteres." })
  .max(24, { message: "O nome de usuário pode ter no máximo 24 caracteres." })
  .regex(/^[a-z0-9._-]+$/i, {
    message: "Use apenas letras, números, ponto, hífen ou underline.",
  });

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, { message: "Informe seu nome completo." })
      .max(120, { message: "Nome muito longo." }),
    username,
    email: z.email({ message: "Informe um e-mail válido." }).trim().toLowerCase(),
    password,
    confirmPassword: z.string(),
    phone: optionalText,
    course: optionalText,
    period: optionalText,
    availability: optionalText,
    priorExperience: optionalText,
    interests: stringList,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, { message: "Informe seu e-mail ou nome de usuário." }),
  password: z.string().min(1, { message: "Informe sua senha." }),
  next: optionalText,
});

export const forgotPasswordSchema = z.object({
  email: z.email({ message: "Informe um e-mail válido." }).trim().toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, { message: "Token inválido." }),
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(3, { message: "Informe seu nome completo." }).max(120),
  phone: optionalText,
  course: optionalText,
  period: optionalText,
  availability: optionalText,
  priorExperience: optionalText,
  bio: optionalText,
  avatarUrl: z
    .union([z.url({ message: "Informe uma URL válida." }), z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
  interests: stringList,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { message: "Informe sua senha atual." }),
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

/** Áreas de interesse sugeridas no cadastro. */
export const INTEREST_OPTIONS = [
  "Programação",
  "Eletrônica",
  "Robótica",
  "Impressão 3D",
  "Inteligência Artificial",
  "Automação",
  "Design",
  "Gestão de projetos",
  "Competições",
  "Pesquisa acadêmica",
] as const;

export const PERIOD_OPTIONS = [
  "1º período",
  "2º período",
  "3º período",
  "4º período",
  "5º período",
  "6º período",
  "7º período",
  "8º período",
  "Outro",
] as const;

export const AVAILABILITY_OPTIONS = [
  "Manhã",
  "Tarde",
  "Noite",
  "Manhã e tarde",
  "Integral",
] as const;
