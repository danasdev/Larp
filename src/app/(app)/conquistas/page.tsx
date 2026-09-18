import { Award, Lock } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { RARITY_LABELS, RARITY_TONES, type Rarity } from "@/lib/domain/enums";
import { cn, formatDate, percent } from "@/lib/utils";
import { getAchievementsForUser } from "@/server/services/achievement.service";

export const metadata: Metadata = { title: "Conquistas" };

export default async function AchievementsPage() {
  const user = await requireUser("/conquistas");
  const achievements = await getAchievementsForUser(user.id);

  const unlocked = achievements.filter((achievement) => achievement.isUnlocked);
  const locked = achievements.filter((achievement) => !achievement.isUnlocked);

  if (achievements.length === 0) {
    return (
      <div className="space-y-6">
        <SectionHeader label="Reconhecimento" title="Conquistas" />
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="Nenhuma conquista cadastrada"
          description="A organização ainda não configurou as conquistas do bootcamp."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Reconhecimento"
        title="Conquistas"
        description="Marcos da sua jornada — cada um representa algo que você construiu ou superou."
      />

      <Card accent>
        <CardBody>
          <div className="flex items-baseline justify-between">
            <span className="label-tech">Desbloqueadas</span>
            <span className="font-mono text-sm text-gold-400">
              {unlocked.length} / {achievements.length}
            </span>
          </div>
          <ProgressBar
            value={percent(unlocked.length, achievements.length)}
            className="mt-2"
            segmented
          />
        </CardBody>
      </Card>

      {unlocked.length > 0 && (
        <section>
          <SectionHeader label={`${unlocked.length} conquistadas`} title="Suas conquistas" />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unlocked.map((achievement) => (
              <Card key={achievement.id} accent>
                <CardBody>
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-400">
                      <Icon name={achievement.icon} className="h-5 w-5" fallback="award" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-medium text-ink">{achievement.name}</p>
                        <Badge tone={RARITY_TONES[achievement.rarity as Rarity] ?? "neutral"}>
                          {RARITY_LABELS[achievement.rarity as Rarity]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-ink-muted">{achievement.description}</p>
                      <p className="mt-2 text-xs text-ink-dim">
                        Desbloqueada em {formatDate(achievement.unlockedAt)}
                        {achievement.xpReward > 0 && ` · +${achievement.xpReward} XP`}
                      </p>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}

      {locked.length > 0 && (
        <section>
          <SectionHeader label={`${locked.length} restantes`} title="A conquistar" />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {locked.map((achievement) => (
              <Card key={achievement.id} className={cn("opacity-70")}>
                <CardBody>
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-overlay text-ink-dim">
                      <Lock className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink-muted">{achievement.name}</p>
                      <p className="mt-1 text-sm text-ink-dim">{achievement.description}</p>
                      {achievement.xpReward > 0 && (
                        <p className="mt-2 font-mono text-xs text-ink-dim">
                          +{achievement.xpReward} XP
                        </p>
                      )}
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
