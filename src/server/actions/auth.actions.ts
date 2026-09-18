"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { generateToken, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ACTIVITY_TYPES } from "@/lib/domain/activity";
import { canAccessAdmin } from "@/lib/domain/roles";
import { serializeStringList } from "@/lib/json";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from "@/lib/validation/auth";
import { logActivity } from "@/server/services/activity.service";
import {
  deleteStoredFile,
  readOptionalFile,
  storeUpload,
} from "@/server/services/file.service";
import {
  blockedMessage,
  checkRateLimit,
  cleanupRateLimits,
  clearRateLimit,
  LOGIN_IP_POLICY,
  LOGIN_POLICY,
  registerFailure,
} from "@/server/services/rate-limit.service";
import { getSettings } from "@/server/services/settings.service";

import { failure, parseForm, success, type FormState } from "./utils";

const RESET_TOKEN_TTL_MINUTES = 60;

/** Origem da requisição, para limitar varredura de contas. */
async function requestOrigin(): Promise<string> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");

  return forwarded?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "desconhecido";
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(registerSchema, formData);
  if (!parsed.ok) return parsed.state;

  const settings = await getSettings();
  if (!settings.registrationOpen) {
    return failure("As inscrições estão encerradas no momento.");
  }

  const { email, username, password, confirmPassword: _confirm, interests, ...profile } = parsed.data;

  const existing = await db.user.findFirst({
    where: { OR: [{ email }, { username: username.toLowerCase() }] },
    select: { email: true, username: true },
  });

  if (existing) {
    return existing.email === email
      ? failure("Este e-mail já está cadastrado.", { email: ["Este e-mail já está cadastrado."] })
      : failure("Este nome de usuário já está em uso.", {
          username: ["Este nome de usuário já está em uso."],
        });
  }

  const user = await db.user.create({
    data: {
      ...profile,
      email,
      username: username.toLowerCase(),
      passwordHash: await hashPassword(password),
      interests: serializeStringList(interests),
      role: "PARTICIPANT",
      status: "INSCRITO",
    },
  });

  await logActivity({
    userId: user.id,
    type: ACTIVITY_TYPES.ACCOUNT_CREATED,
    message: "Conta criada na plataforma da LARP",
  });

  await createSession({
    userId: user.id,
    role: user.role,
    username: user.username,
    name: user.fullName,
    sessionVersion: user.sessionVersion,
  });

  redirect("/dashboard");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(loginSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { identifier, password, next } = parsed.data;
  const normalized = identifier.toLowerCase();

  // Duas chaves: a conta alvo e a origem da requisição. A primeira barra
  // tentativa de senha em loop numa conta; a segunda, varredura de várias.
  const accountKey = `login:${normalized}`;
  const originKey = `login-origin:${await requestOrigin()}`;

  for (const key of [accountKey, originKey]) {
    const guard = await checkRateLimit(key);
    if (!guard.allowed) return failure(blockedMessage(guard.retryAfterSeconds));
  }

  const user = await db.user.findFirst({
    where: { OR: [{ email: normalized }, { username: normalized }] },
  });

  // Mensagem genérica: não revela se o e-mail existe.
  const invalid = failure("E-mail/usuário ou senha incorretos.");

  // Conta inexistente e senha errada são contabilizadas igual, para o tempo
  // e o comportamento da resposta não denunciarem quais contas existem.
  const rejectAttempt = async (message: FormState) => {
    const [account, origin] = await Promise.all([
      registerFailure(accountKey, LOGIN_POLICY),
      registerFailure(originKey, LOGIN_IP_POLICY),
    ]);

    if (!account.allowed) return failure(blockedMessage(account.retryAfterSeconds));
    if (!origin.allowed) return failure(blockedMessage(origin.retryAfterSeconds));

    return message;
  };

  if (!user) return rejectAttempt(invalid);
  if (!(await verifyPassword(password, user.passwordHash))) return rejectAttempt(invalid);

  if (!user.active) {
    return rejectAttempt(
      failure("Esta conta está desativada. Fale com a organização da LARP."),
    );
  }

  await Promise.all([clearRateLimit(accountKey), clearRateLimit(originKey)]);
  void cleanupRateLimits();

  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  await logActivity({
    userId: user.id,
    type: ACTIVITY_TYPES.LOGIN,
    message: "Acessou a plataforma",
  });

  await createSession({
    userId: user.id,
    role: user.role,
    username: user.username,
    name: user.fullName,
    sessionVersion: user.sessionVersion,
  });

  const fallback = canAccessAdmin(user.role) ? "/admin" : "/dashboard";
  // Só aceita destinos internos — evita open redirect.
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;

  redirect(target);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

/**
 * Recuperação de senha.
 *
 * Não há serviço de e-mail configurado: o token é persistido e, em
 * desenvolvimento, o link é devolvido na própria tela. Para produção,
 * basta enviar `resetUrl` por e-mail neste ponto (ver README).
 */
export async function forgotPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseForm(forgotPasswordSchema, formData);
  if (!parsed.ok) return parsed.state;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });

  const genericMessage =
    "Se este e-mail estiver cadastrado, enviaremos as instruções de recuperação.";

  if (!user) return success(genericMessage);

  const token = generateToken();
  const tokenHash = await hashPassword(token);

  await db.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60_000),
    },
  });

  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/redefinir-senha?token=${token}&user=${user.id}`;

  if (process.env.NODE_ENV === "production") {
    return success(genericMessage);
  }

  return success(genericMessage, { resetUrl });
}

export async function resetPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseForm(resetPasswordSchema, formData);
  if (!parsed.ok) return parsed.state;

  const userId = String(formData.get("user") ?? "");
  if (!userId) return failure("Link de recuperação inválido.");

  const candidates = await db.passwordResetToken.findMany({
    where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  let matched: (typeof candidates)[number] | null = null;
  for (const candidate of candidates) {
    if (await verifyPassword(parsed.data.token, candidate.tokenHash)) {
      matched = candidate;
      break;
    }
  }

  if (!matched) {
    return failure("Link de recuperação inválido ou expirado. Solicite um novo.");
  }

  await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: {
        passwordHash: await hashPassword(parsed.data.password),
        // Derruba toda sessão aberta: se a conta foi comprometida, quem
        // estava dentro perde o acesso no ato da redefinição.
        sessionVersion: { increment: 1 },
      },
    }),
    // Invalida todos os tokens pendentes do usuário, inclusive o usado.
    db.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);

  // Uma senha nova também zera o bloqueio por tentativas daquela conta.
  const account = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, username: true },
  });

  if (account) {
    await Promise.all([
      clearRateLimit(`login:${account.email}`),
      clearRateLimit(`login:${account.username}`),
    ]);
  }

  return success("Senha redefinida. Você já pode entrar com a nova senha.");
}

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return failure("Sessão expirada. Entre novamente.");

  const parsed = parseForm(updateProfileSchema, formData);
  if (!parsed.ok) return parsed.state;

  const { interests, avatarUrl, ...rest } = parsed.data;

  const upload = readOptionalFile(formData, "avatarFile");
  const removeAvatar = formData.get("removeAvatar") === "on";

  const current = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { avatarUrl: true, avatarFileId: true },
  });

  // A foto só muda quando houve pedido explícito. Salvar o perfil sem tocar
  // no campo mantém a imagem atual — senão editar o curso apagaria a foto.
  let avatar: { url: string | null; fileId: string | null } = {
    url: current.avatarUrl,
    fileId: current.avatarFileId,
  };

  if (upload) {
    const stored = await storeUpload({
      file: upload,
      scope: "AVATAR",
      uploadedById: user.id,
    });

    if (!stored.ok) return failure(stored.error, { avatarFile: [stored.error] });

    avatar = { url: stored.data.url, fileId: stored.data.id };
  } else if (removeAvatar) {
    avatar = { url: null, fileId: null };
  } else if (avatarUrl) {
    // Passou a usar um endereço externo.
    avatar = { url: avatarUrl, fileId: null };
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      ...rest,
      avatarUrl: avatar.url,
      avatarFileId: avatar.fileId,
      interests: serializeStringList(interests),
    },
  });

  // A foto anterior só é apagada depois que a nova entrou.
  if (current.avatarFileId && current.avatarFileId !== avatar.fileId) {
    await deleteStoredFile(current.avatarFileId);
  }

  await logActivity({
    userId: user.id,
    type: ACTIVITY_TYPES.PROFILE_UPDATED,
    message: "Atualizou o perfil",
  });

  revalidatePath("/perfil");

  return success("Perfil atualizado.");
}

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) return failure("Sessão expirada. Entre novamente.");

  const parsed = parseForm(changePasswordSchema, formData);
  if (!parsed.ok) return parsed.state;

  const user = await db.user.findUniqueOrThrow({ where: { id: sessionUser.id } });

  if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return failure("Senha atual incorreta.", { currentPassword: ["Senha atual incorreta."] });
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      sessionVersion: { increment: 1 },
    },
  });

  // A versão nova invalidaria também a sessão de quem acabou de trocar a
  // senha; reemitir o cookie mantém esta aba conectada e derruba só as outras.
  await createSession({
    userId: updated.id,
    role: updated.role,
    username: updated.username,
    name: updated.fullName,
    sessionVersion: updated.sessionVersion,
  });

  return success(
    "Senha alterada. Os acessos abertos em outros dispositivos foram encerrados.",
  );
}
