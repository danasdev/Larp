import { Award, Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";

import {
  AchievementFormModal,
  DeleteAchievementButton,
  type AchievementValues,
} from "@/components/admin/misc-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  ACHIEVEMENT_CONDITION_LABELS,
  RARITY_LABELS,
  RARITY_TONES,
  type AchievementCondition,
  type Rarity,
} from "@/lib/domain/enums";

export const metadata: Metadata = { title: "Conquistas" };

export default async function AdminAchievementsPage() {
  await requirePermission("achievements.manage");

  const achievements = await db.achievement.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: { _count: { select: { unlocks: true } } },
  });

  const toValues = (achievement: (typeof achievements)[number]): AchievementValues => ({
    id: achievement.id,
    key: achievement.key,
    name: achievement.name,
    description: achievement.description,
    icon: achievement.icon,
    rarity: achievement.rarity,
    xpReward: achievement.xpReward,
    conditionType: achievement.conditionType,
    conditionValue: achievement.conditionValue,
    order: achievement.order,
    active: achievement.active,
  });

  return (
    <div>
      <SectionHeader
        label={`${achievements.length} conquistas`}
        title="Conquistas"
        description="Marcos que reconhecem o percurso do participante — não só o desempenho."
        action={
          <AchievementFormModal
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Nova conquista
              </Button>
            }
          />
        }
      />

      {achievements.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="Nenhuma conquista cadastrada"
          description="Crie conquistas para reconhecer marcos como o primeiro circuito ou o primeiro código."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((achievement) => (
            <Card key={achievement.id} className={achievement.active ? undefined : "opacity-60"}>
              <CardBody className="flex h-full flex-col">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-400">
                    <Icon name={achievement.icon} className="h-5 w-5" fallback="award" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{achievement.name}</p>
                    <p className="font-mono text-xs text-ink-dim">{achievement.key}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <AchievementFormModal
                      achievement={toValues(achievement)}
                      trigger={
                        <Button variant="ghost" size="sm" title="Editar">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      }
                    />
                    <DeleteAchievementButton achievementId={achievement.id} />
                  </div>
                </div>

                <p className="mt-3 flex-1 text-sm text-ink-muted">{achievement.description}</p>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                  <Badge tone={RARITY_TONES[achievement.rarity as Rarity] ?? "neutral"}>
                    {RARITY_LABELS[achievement.rarity as Rarity]}
                  </Badge>
                  {achievement.xpReward > 0 && (
                    <Badge tone="gold">+{achievement.xpReward} XP</Badge>
                  )}
                  {!achievement.active && <Badge tone="muted">Inativa</Badge>}
                  <span className="ml-auto text-xs text-ink-dim">
                    {achievement._count.unlocks} desbloqueio(s)
                  </span>
                </div>

                <p className="mt-2 text-xs text-ink-dim">
                  {ACHIEVEMENT_CONDITION_LABELS[
                    achievement.conditionType as AchievementCondition
                  ] ?? achievement.conditionType}
                  {achievement.conditionType !== "MANUAL" &&
                    achievement.conditionType !== "TEAM_JOINED" &&
                    ` · ${achievement.conditionValue}`}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
