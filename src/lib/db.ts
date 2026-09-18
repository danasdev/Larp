import "server-only";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * Cliente Prisma compartilhado.
 *
 * O Prisma 7 exige um driver adapter. Para migrar para PostgreSQL:
 *   1. `provider = "postgresql"` em prisma/schema.prisma
 *   2. `npm i @prisma/adapter-pg`
 *   3. troque o adapter abaixo por `new PrismaPg({ connectionString: url })`
 *
 * Em desenvolvimento a instância é guardada no escopo global para
 * sobreviver ao hot reload do Next e não esgotar conexões.
 */
function createPrismaClient() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error(
      "DATABASE_URL não está definida. Copie .env.example para .env antes de iniciar.",
    );
  }

  const adapter = new PrismaBetterSqlite3({ url });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
