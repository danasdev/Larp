import { Plus, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CreateTeamModal } from "@/components/admin/team-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { AvatarGroup, StatCard } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { TEAM_STATUS_LABELS, type TeamStatus } from "@/lib/domain/enums";
import { formatNumber, hexToRgba } from "@/lib/utils";
import { getTeamRanking } from "@/server/services/team.service";

export const metadata: Metadata = { title: "Equipes" };

export default async function AdminTeamsPage() {
  await requirePermission("teams.view");

  const [teams, cohorts, ranking] = await Promise.all([
    db.team.findMany({
      orderBy: { code: "asc" },
      include: {
        cohort: { select: { name: true } },
        members: {
          include: { user: { select: { id: true, fullName: true, avatarUrl: true, xp: true } } },
        },
        _count: { select: { members: true } },
      },
    }),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getTeamRanking(),
  ]);

  const positionMap = new Map(ranking.map((entry) => [entry.id, entry.position]));
  const approvedMap = new Map(ranking.map((entry) => [entry.id, entry.challengesApproved]));
  const maxXp = ranking[0]?.xp || 1;

  const nextCode = String(teams.length + 1).padStart(2, "0");
  const unassigned = await db.user.count({
    where: { role: "PARTICIPANT", active: true, teamMembership: null },
  });

  return (
    <div>
      <SectionHeader
        label={`${teams.length} equipes`}
        title="Equipes"
        description="Crie as equipes e distribua os PINs. O PIN é exibido apenas na geração."
        action={
          <CreateTeamModal
            cohorts={cohorts}
            nextCode={nextCode}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Nova equipe
              </Button>
            }
          />
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Equipes" value={teams.length} />
        <StatCard
          label="Integrantes alocados"
          value={teams.reduce((total, team) => total + team._count.members, 0)}
        />
        <StatCard label="Sem equipe" value={unassigned} tone={unassigned > 0 ? "warning" : "default"} />
        <StatCard
          label="Equipes vazias"
          value={teams.filter((team) => team._count.members === 0).length}
        />
      </div>

      {teams.length === 0 ? (
        <EmptyState
          icon={<UsersRound className="h-5 w-5" />}
          title="Nenhuma equipe criada"
          description="Crie as equipes antes de distribuir os PINs aos participantes."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => {
            const xp = team.members.reduce((total, member) => total + member.user.xp, 0);
            const status = team.status as TeamStatus;

            return (
              <Link key={team.id} href={`/admin/equipes/${team.id}`}>
                <Card
                  interactive
                  className="h-full border-transparent"
                  style={{ borderColor: hexToRgba(team.color, 0.28) }}
                >
                  <CardBody className="flex h-full flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-lg"
                          style={{
                            backgroundColor: hexToRgba(team.color, 0.14),
                            borderColor: hexToRgba(team.color, 0.35),
                          }}
                        >
                          {team.emblem ?? team.code}
                        </span>
                        <div className="min-w-0">
                          <p className="label-tech">Equipe {team.code}</p>
                          <p className="truncate font-display font-semibold text-ink">
                            {team.name}
                          </p>
                        </div>
                      </div>

                      {positionMap.get(team.id) && (
                        <Badge tone="gold">#{positionMap.get(team.id)}</Badge>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <AvatarGroup
                        people={team.members.map((member) => member.user)}
                        max={5}
                        size="xs"
                      />
                      <span className="text-xs text-ink-dim">
                        {team._count.members}/{team.maxMembers}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1 flex items-baseline justify-between text-xs">
                        <span className="text-ink-dim">
                          {approvedMap.get(team.id) ?? 0} desafios
                        </span>
                        <span className="font-mono text-gold-400">{formatNumber(xp)} XP</span>
                      </div>
                      <ProgressBar value={(xp / maxXp) * 100} size="sm" />
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <Badge tone={status === "OPEN" ? "success" : status === "LOCKED" ? "warning" : "muted"}>
                        {TEAM_STATUS_LABELS[status]}
                      </Badge>
                      {team.cohort && (
                        <span className="truncate text-xs text-ink-dim">{team.cohort.name}</span>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
