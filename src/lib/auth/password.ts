import "server-only";

import bcrypt from "bcryptjs";

const ROUNDS = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** O PIN da equipe recebe o mesmo tratamento de uma senha. */
export const hashPin = hashPassword;
export const verifyPin = verifyPassword;

/** Gera um PIN numérico de 6 dígitos criptograficamente seguro. */
export function generatePin(length = 6): string {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, (byte) => String(byte % 10)).join("");
}

/** Token opaco para recuperação de senha. */
export function generateToken(bytes = 32): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);

  return Array.from(buffer, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
