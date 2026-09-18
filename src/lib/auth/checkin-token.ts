import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Token rotativo do check-in presencial.
 *
 * Um QR fixo seria trivial de burlar: bastaria fotografar o código e mandar
 * no grupo para quem está em casa marcar presença. Aqui o token é derivado do
 * segredo do encontro e da janela de tempo atual (mesma ideia de um app
 * autenticador), então o print perde a validade em menos de um minuto.
 *
 * A verificação aceita a janela atual e a anterior, o que dá margem para o
 * tempo entre apontar a câmera e a página abrir, e para pequenos desvios de
 * relógio entre o servidor e o dispositivo.
 */

const WINDOW_SECONDS = 30;
const TOKEN_LENGTH = 12;

export function generateCheckInSecret(): string {
  return randomBytes(32).toString("base64url");
}

function windowIndex(at: Date): number {
  return Math.floor(at.getTime() / (WINDOW_SECONDS * 1000));
}

function sign(secret: string, meetingId: string, index: number): string {
  return createHmac("sha256", secret)
    .update(`${meetingId}:${index}`)
    .digest("base64url")
    .slice(0, TOKEN_LENGTH);
}

export function currentCheckInToken(secret: string, meetingId: string, at = new Date()): string {
  return sign(secret, meetingId, windowIndex(at));
}

/** Segundos até o token atual expirar — usado para agendar o refresh do QR. */
export function secondsUntilRotation(at = new Date()): number {
  const elapsed = (at.getTime() / 1000) % WINDOW_SECONDS;
  return Math.max(1, Math.ceil(WINDOW_SECONDS - elapsed));
}

function safeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);

  if (left.length !== right.length) return false;

  return timingSafeEqual(left, right);
}

export function isValidCheckInToken(
  token: string,
  secret: string,
  meetingId: string,
  at = new Date(),
): boolean {
  if (!token || token.length !== TOKEN_LENGTH) return false;

  const index = windowIndex(at);

  // A janela anterior continua válida para não punir quem escaneou no limite.
  return (
    safeEquals(token, sign(secret, meetingId, index)) ||
    safeEquals(token, sign(secret, meetingId, index - 1))
  );
}
