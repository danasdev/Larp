import type { Metadata } from "next";

import { SettingsForm } from "@/components/admin/misc-forms";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ROLE_LABELS, type Role } from "@/lib/domain/roles";
import { formatNumber } from "@/lib/utils";
import { getLevelTiers } from "@/server/services/level.service";
import { getActiveCriteria } from "@/server/services/evaluation.service";
import { getSettings } from "@/server/services/settings.service";

export const metadata: Metadata = { title: "Configurações" };

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");

  const [settings, tiers, criteria, staff] = await Promise.all([
    getSettings(),
    getLevelTiers(),
    getActiveCriteria(),
    db.user.findMany({
      where: { role: { not: "PARTICIPANT" } },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, email: true, role: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Plataforma"
        title="Configurações"
        description="Ajustes gerais do bootcamp, ranking e inscrições."
      />

      <SettingsForm settings={settings} />

      <section>
        <SectionHeader label="Gamificação" title="Faixas de nível" className="mb-3" />

        <Card>
          <CardBody>
            <ol className="divide-y divide-line/60">
              {tiers.map((tier) => (
                <li key={tier.level} className="flex items-center gap-4 py-3">
                  <span className="w-8 shrink-0 text-center font-display text-lg font-bold text-gold-400">
                    {tier.level}
                  </span>
                  <span className="flex-1 text-sm text-ink">{tier.name}</span>
                  <span className="font-mono text-xs text-ink-dim">
                    a partir de {formatNumber(tier.minXp)} XP
                  </span>
                </li>
              ))}
            </ol>

            <Alert tone="info" className="mt-4">
              As faixas ficam na tabela <code className="font-mono">LevelTier</code>. Ajuste os
              nomes e limiares pelo seed ou diretamente no banco (<code className="font-mono">
                npm run db:studio
              </code>).
            </Alert>
          </CardBody>
        </Card>
      </section>

      <section>
        <SectionHeader
          label={`${criteria.length} critérios`}
          title="Critérios de avaliação"
          className="mb-3"
        />

        <Card>
          <CardBody>
            <ul className="divide-y divide-line/60">
              {criteria.map((criterion) => (
                <li key={criterion.id} className="py-3">
                  <p className="text-sm font-medium text-ink">{criterion.label}</p>
                  {criterion.description && (
                    <p className="mt-0.5 text-xs text-ink-dim">{criterion.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </section>

      <section>
        <SectionHeader
          label={`${staff.length} pessoas`}
          title="Equipe da organização"
          description="Papéis com acesso à área administrativa. Altere o papel na ficha do usuário."
          className="mb-3"
        />

        <Card>
          <CardBody>
            <ul className="divide-y divide-line/60">
              {staff.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-ink">{member.fullName}</p>
                    <p className="truncate text-xs text-ink-dim">{member.email}</p>
                  </div>
                  <span className="label-tech shrink-0">
                    {ROLE_LABELS[member.role as Role] ?? member.role}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
