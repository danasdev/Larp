import "server-only";

import { db } from "@/lib/db";

/**
 * Limitação de tentativas (força bruta).
 *
 * Modelo de janela fixa com bloqueio: dentro de `windowSeconds` são toleradas
 * `maxAttempts` falhas; ao estourar, o escopo fica bloqueado por `blockSeconds`.
 *
 * O contador é persistido no banco de propósito. Um `Map` em memória seria mais
 * rápido, mas zeraria a cada reinício e não valeria nada com a aplicação rodando
 * em mais de uma instância — que é justamente o cenário de produção.
 *
 * Uso:
 *   const guard = await checkRateLimit(key, POLICY);   // antes de tentar
 *   ...
 *   await registerFailure(key, POLICY);                 // se falhou
 *   await clearRateLimit(key);                          // se deu certo
 */

export type RateLimitPolicy = {
  maxAttempts: number;
  windowSeconds: number;
  blockSeconds: number;
};

/** Login: protege uma conta específica contra tentativa de senha em loop. */
export const LOGIN_POLICY: RateLimitPolicy = {
  maxAttempts: 8,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
};

/** Login por origem: contém varredura de muitas contas a partir do mesmo lugar. */
export const LOGIN_IP_POLICY: RateLimitPolicy = {
  maxAttempts: 30,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
};

/** PIN de equipe: 6 dígitos são poucos, então a folga aqui é pequena. */
export const TEAM_PIN_POLICY: RateLimitPolicy = {
  maxAttempts: 5,
  windowSeconds: 10 * 60,
  blockSeconds: 10 * 60,
};

export type RateLimitResult = {
  allowed: boolean;
  /** Segundos restantes de bloqueio (0 quando liberado). */
  retryAfterSeconds: number;
};

const ALLOWED: RateLimitResult = { allowed: true, retryAfterSeconds: 0 };

function secondsUntil(date: Date): number {
  return Math.max(1, Math.ceil((date.getTime() - Date.now()) / 1000));
}

/** Verifica se o escopo está bloqueado, sem contabilizar tentativa. */
export async function checkRateLimit(key: string): Promise<RateLimitResult> {
  const record = await db.rateLimit.findUnique({ where: { key } });

  if (!record?.blockedUntil) return ALLOWED;
  if (record.blockedUntil <= new Date()) return ALLOWED;

  return { allowed: false, retryAfterSeconds: secondsUntil(record.blockedUntil) };
}

/**
 * Contabiliza uma falha e bloqueia o escopo quando o limite é atingido.
 * Devolve o estado resultante — já bloqueado ou ainda liberado.
 */
export async function registerFailure(
  key: string,
  policy: RateLimitPolicy,
): Promise<RateLimitResult> {
  const now = new Date();
  const record = await db.rateLimit.findUnique({ where: { key } });

  // Primeira falha do escopo.
  if (!record) {
    await db.rateLimit.create({ data: { key, attempts: 1, windowStart: now } });
    return ALLOWED;
  }

  // Ainda bloqueado: mantém o bloqueio, sem estendê-lo indefinidamente.
  if (record.blockedUntil && record.blockedUntil > now) {
    return { allowed: false, retryAfterSeconds: secondsUntil(record.blockedUntil) };
  }

  const windowExpired =
    now.getTime() - record.windowStart.getTime() > policy.windowSeconds * 1000;

  // Janela vencida (ou bloqueio já cumprido): recomeça a contagem.
  if (windowExpired || record.blockedUntil) {
    await db.rateLimit.update({
      where: { key },
      data: { attempts: 1, windowStart: now, blockedUntil: null },
    });
    return ALLOWED;
  }

  const attempts = record.attempts + 1;

  if (attempts >= policy.maxAttempts) {
    const blockedUntil = new Date(now.getTime() + policy.blockSeconds * 1000);

    await db.rateLimit.update({ where: { key }, data: { attempts, blockedUntil } });

    return { allowed: false, retryAfterSeconds: secondsUntil(blockedUntil) };
  }

  await db.rateLimit.update({ where: { key }, data: { attempts } });

  return ALLOWED;
}

/** Zera o contador após uma tentativa bem-sucedida. */
export async function clearRateLimit(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}

/** Mensagem pronta para o usuário, sem revelar detalhes do mecanismo. */
export function blockedMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60);

  return `Muitas tentativas seguidas. Tente novamente em ${minutes} ${
    minutes === 1 ? "minuto" : "minutos"
  }.`;
}

/**
 * Remove contadores vencidos. Chamado de forma oportunista para a tabela não
 * crescer sem limite — não precisa de agendador.
 */
export async function cleanupRateLimits(): Promise<void> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  try {
    await db.rateLimit.deleteMany({
      where: { updatedAt: { lt: cutoff }, blockedUntil: null },
    });
  } catch (error) {
    console.error("[rate-limit] falha na limpeza", error);
  }
}
