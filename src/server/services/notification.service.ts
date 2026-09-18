import "server-only";

import { db } from "@/lib/db";
import type { NotificationKind } from "@/lib/domain/enums";

import type { DbClient } from "./types";

type NotifyInput = {
  userId: string;
  title: string;
  body?: string;
  kind?: NotificationKind;
  link?: string;
  client?: DbClient;
};

export async function notify({
  userId,
  title,
  body,
  kind = "INFO",
  link,
  client = db,
}: NotifyInput): Promise<void> {
  try {
    await client.notification.create({
      data: { userId, title, body, kind, link },
    });
  } catch (error) {
    console.error("[notification] falha ao notificar", { userId, title, error });
  }
}

/** Notifica vários participantes de uma vez (ex.: novo desafio publicado). */
export async function notifyMany(
  userIds: string[],
  payload: Omit<NotifyInput, "userId" | "client">,
): Promise<void> {
  if (userIds.length === 0) return;

  try {
    await db.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        title: payload.title,
        body: payload.body,
        kind: payload.kind ?? "INFO",
        link: payload.link,
      })),
    });
  } catch (error) {
    console.error("[notification] falha ao notificar em lote", error);
  }
}

export async function getNotifications(userId: string, limit = 30) {
  return db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function countUnread(userId: string): Promise<number> {
  return db.notification.count({ where: { userId, readAt: null } });
}

export async function markAsRead(userId: string, notificationId: string): Promise<void> {
  await db.notification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function markAllAsRead(userId: string): Promise<void> {
  await db.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
