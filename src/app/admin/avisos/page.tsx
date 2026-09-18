import { Megaphone, Pencil, Pin, Plus } from "lucide-react";
import type { Metadata } from "next";

import {
  AnnouncementFormModal,
  DeleteAnnouncementButton,
  type AnnouncementValues,
} from "@/components/admin/misc-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  ANNOUNCEMENT_AUDIENCE_LABELS,
  ANNOUNCEMENT_PRIORITY_LABELS,
  ANNOUNCEMENT_PRIORITY_TONES,
  type AnnouncementAudience,
  type AnnouncementPriority,
} from "@/lib/domain/enums";
import { formatDateTime } from "@/lib/utils";
import { getAllAnnouncements } from "@/server/services/announcement.service";

export const metadata: Metadata = { title: "Avisos" };

export default async function AdminAnnouncementsPage() {
  await requirePermission("announcements.manage");

  const [announcements, cohorts, teams] = await Promise.all([
    getAllAnnouncements(),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.team.findMany({ orderBy: { code: "asc" }, select: { id: true, name: true } }),
  ]);

  const toValues = (announcement: (typeof announcements)[number]): AnnouncementValues => ({
    id: announcement.id,
    title: announcement.title,
    body: announcement.body,
    priority: announcement.priority,
    audience: announcement.audience,
    cohortId: announcement.cohortId,
    teamId: announcement.teamId,
    pinned: announcement.pinned,
    active: announcement.active,
  });

  return (
    <div>
      <SectionHeader
        label={`${announcements.length} avisos`}
        title="Avisos da LARP"
        description="Comunicados aparecem na dashboard e geram notificação ao serem publicados."
        action={
          <AnnouncementFormModal
            cohorts={cohorts}
            teams={teams}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Novo aviso
              </Button>
            }
          />
        }
      />

      {announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="Nenhum aviso publicado"
          description="Use os avisos para comunicar horários, mudanças e informações importantes."
        />
      ) : (
        <div className="space-y-3">
          {announcements.map((announcement) => {
            const priority = announcement.priority as AnnouncementPriority;
            const audience = announcement.audience as AnnouncementAudience;

            return (
              <Card
                key={announcement.id}
                className={announcement.active ? undefined : "opacity-60"}
              >
                <CardBody>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={ANNOUNCEMENT_PRIORITY_TONES[priority]}>
                          {ANNOUNCEMENT_PRIORITY_LABELS[priority]}
                        </Badge>
                        <Badge tone="neutral">
                          {ANNOUNCEMENT_AUDIENCE_LABELS[audience]}
                          {announcement.team ? ` · ${announcement.team.name}` : ""}
                        </Badge>
                        {announcement.pinned && (
                          <Pin className="h-3.5 w-3.5 text-gold-500" aria-label="Fixado" />
                        )}
                        {!announcement.active && <Badge tone="muted">Inativo</Badge>}
                      </div>

                      <h3 className="mt-2 font-display font-semibold text-ink">
                        {announcement.title}
                      </h3>

                      <p className="mt-1.5 line-clamp-3 text-sm whitespace-pre-line text-ink-muted">
                        {announcement.body}
                      </p>

                      <p className="mt-2 text-xs text-ink-dim">
                        {announcement.author.fullName} ·{" "}
                        {formatDateTime(announcement.publishedAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <AnnouncementFormModal
                        announcement={toValues(announcement)}
                        cohorts={cohorts}
                        teams={teams}
                        trigger={
                          <Button variant="ghost" size="sm" title="Editar">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                      <DeleteAnnouncementButton announcementId={announcement.id} />
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
