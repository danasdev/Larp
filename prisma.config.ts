import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Executado automaticamente por `prisma migrate reset`.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations precisam de conexão direta. A integração Neon da Vercel
    // expõe a URL sem pooler em DATABASE_URL_UNPOOLED; localmente basta DATABASE_URL.
    url: process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DATABASE_URL"],
  },
});
