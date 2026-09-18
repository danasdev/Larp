import { Megaphone, Pin } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth/session";
import {
  ANNOUNCEMENT_PRIORITY_LABELS,
  ANNOUNCEMENT_PRIORITY_TONES,
  type AnnouncementPriority,
} from "@/lib/domain/enums";
import { formatDateTime } from "@/lib/utils";
import { getAnnouncementsForUser } from "@/server/services/announcement.service";

export const metadata: Metadata = { title: "Avisos" };

export default async function AnnouncementsPage() {
  const user = await requireUser("/avisos");
  const announcements = await getAnnouncementsForUser(user.id);

  return (
    <div className="space-y-6">
      <SectionHeader
        label="Comunicação"
        title="Avisos da LARP"
        description="Comunicados, mudanças de horário e informações importantes."
      />

      {announcements.length > 0 ? (
        <div className="space-y-3">
          {announcements.map((announcement) => {
            const priority = announcement.priority as AnnouncementPriority;

            return (
              <Card key={announcement.id} accent={announcement.pinned || priority === "URGENT"}>
                <CardBody>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={ANNOUNCEMENT_PRIORITY_TONES[priority]}>
                      {ANNOUNCEMENT_PRIORITY_LABELS[priority]}
                    </Badge>
                    {announcement.pinned && (
                      <Pin className="h-3.5 w-3.5 text-gold-500" aria-label="Fixado" />
                    )}
                    <span className="ml-auto text-xs text-ink-dim">
                      {formatDateTime(announcement.publishedAt)}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-semibold text-ink">
                    {announcement.title}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-muted">
                    {announcement.body}
                  </p>

                  <p className="mt-3 text-xs text-ink-dim">
                    Publicado por {announcement.author.fullName}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="Nenhum aviso publicado"
          description="Quando a organização publicar comunicados, eles aparecem aqui."
        />
      )}
    </div>
  );
}
