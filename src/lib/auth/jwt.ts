import { SignJWT, jwtVerify } from "jose";

/**
 * Assinatura/verificação do token de sessão.
 *
 * Mantido sem dependências de Node (usa apenas Web Crypto via `jose`)
 * para poder ser importado também pelo middleware, que roda no Edge.
 */

export const SESSION_COOKIE = "larp_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias
const ISSUER = "larp-platform";

export type SessionPayload = {
  userId: string;
  role: string;
  username: string;
  name: string;
  /**
   * Versão da sessão no momento da emissão. O servidor compara com o valor
   * atual do usuário; qualquer troca de senha incrementa o contador e
   * derruba os tokens emitidos antes.
   */
  sessionVersion: number;
};

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET ausente ou muito curto (mínimo 32 caracteres). Verifique o arquivo .env.",
    );
  }

  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: ISSUER });

    if (
      typeof payload.userId !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.sessionVersion !== "number"
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      role: payload.role,
      username: payload.username,
      name: payload.name,
      sessionVersion: payload.sessionVersion,
    };
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
  secure: process.env.NODE_ENV === "production",
} as const;
