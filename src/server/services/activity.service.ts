import "server-only";

import { db } from "@/lib/db";
import type { ActivityType } from "@/lib/domain/activity";
import { serializeMetadata } from "@/lib/json";

import type { DbClient } from "./types";

type LogInput = {
  userId: string;
  type: ActivityType;
  message: string;
  metadata?: Record<string, unknown>;
  /** Permite participar de uma transação em andamento. */
  client?: DbClient;
};

/**
 * Registra um evento no histórico do participante.
 *
 * O histórico é a base do acompanhamento de evolução, então falhas aqui
 * nunca devem derrubar a ação principal do usuário.
 */
export async function logActivity({
  userId,
  type,
  message,
  metadata,
  client = db,
}: LogInput): Promise<void> {
  try {
    await client.activityLog.create({
      data: {
        userId,
        type,
        message,
        metadata: serializeMetadata(metadata),
      },
    });
  } catch (error) {
    console.error("[activity] falha ao registrar atividade", { userId, type, error });
  }
}

export async function getUserActivity(userId: string, limit = 30) {
  return db.activityLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
