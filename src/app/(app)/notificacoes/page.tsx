import { Bell, CheckCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/auth/session";
import type { NotificationKind } from "@/lib/domain/enums";
import { cn, formatRelative } from "@/lib/utils";
import { markAllNotificationsReadAction } from "@/server/actions/participant.actions";
import { countUnread, getNotifications } from "@/server/services/notification.service";

export const metadata: Metadata = { title: "Notificações" };

const KIND_ICONS: Record<NotificationKind, string> = {
  INFO: "megaphone",
  CHALLENGE: "flag",
  EVALUATION: "clipboard-check",
  TEAM: "users",
  ACHIEVEMENT: "award",
  MATERIAL: "book-open",
  DEADLINE: "timer",
  XP: "zap",
};

export default async function NotificationsPage() {
  const user = await requireUser("/notificacoes");
  const [notifications, unread] = await Promise.all([
    getNotifications(user.id, 60),
    countUnread(user.id),
  ]);

  return (
    <div className="space-y-6">
      <SectionHeader
        label={unread > 0 ? `${unread} não lidas` : "Tudo em dia"}
        title="Notificações"
        action={
          unread > 0 ? (
            <ActionButton action={markAllNotificationsReadAction} variant="secondary">
              <CheckCheck className="h-3.5 w-3.5" />
              Marcar todas como lidas
            </ActionButton>
          ) : undefined
        }
      />

      {notifications.length > 0 ? (
        <div className="space-y-2">
          {notifications.map((notification) => {
            const isUnread = notification.readAt === null;

            const body = (
              <Card
                accent={isUnread}
                interactive={Boolean(notification.link)}
                className={cn(!isUnread && "opacity-80")}
              >
                <CardBody className="flex items-start gap-3 py-3.5">
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                      isUnread
                        ? "border-gold-500/30 bg-gold-500/10 text-gold-400"
                        : "border-line bg-overlay text-ink-dim",
                    )}
                  >
                    <Icon
                      name={KIND_ICONS[notification.kind as NotificationKind] ?? "megaphone"}
                      className="h-4 w-4"
                      fallback="megaphone"
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", isUnread ? "font-medium text-ink" : "text-ink-muted")}>
                      {notification.title}
                    </p>
                    {notification.body && (
                      <p className="mt-0.5 text-sm text-ink-muted">{notification.body}</p>
                    )}
                    <p className="mt-1 text-xs text-ink-dim">
                      {formatRelative(notification.createdAt)}
                    </p>
                  </div>

                  {isUnread && (
                    <span
                      aria-label="Não lida"
                      className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold-500"
                    />
                  )}
                </CardBody>
              </Card>
            );

            return notification.link ? (
              <Link key={notification.id} href={notification.link} className="block">
                {body}
              </Link>
            ) : (
              <div key={notification.id}>{body}</div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="Nenhuma notificação"
          description="Avisos sobre desafios, avaliações e conquistas aparecem aqui."
        />
      )}
    </div>
  );
}
