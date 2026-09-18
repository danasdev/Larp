import "server-only";

import { createHmac } from "node:crypto";

/**
 * Índice cego do PIN de equipe.
 *
 * O PIN é guardado com bcrypt (irreversível), o que impediria localizar a
 * equipe a partir do PIN digitado sem varrer todas as equipes. Este HMAC,
 * derivado com o `AUTH_SECRET` (que não vive no banco), permite a busca
 * direta e garante unicidade — sem tornar o PIN recuperável a partir de um
 * dump do banco de dados.
 */
export function pinLookupHash(pin: string): string {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("AUTH_SECRET é obrigatório para processar PINs de equipe.");
  }

  return createHmac("sha256", secret).update(pin.trim()).digest("hex");
}
