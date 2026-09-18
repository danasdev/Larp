import { Award, Flag, Trophy, Users } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Avatar, TeamChip } from "@/components/ui/data";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { cn, formatNumber } from "@/lib/utils";
import { getIndividualRanking } from "@/server/services/ranking.service";
import { getSettings } from "@/server/services/settings.service";
import { getTeamRanking } from "@/server/services/team.service";

export const metadata: Metadata = { title: "Ranking" };

const MEDALS = ["text-gold-400", "text-ink-muted", "text-warning"];

export default async function RankingPage() {
  const user = await requireUser("/ranking");
  const settings = await getSettings();

  if (!settings.rankingEnabled || !settings.rankingVisibleToParticipants) {
    return (
      <div className="space-y-6">
        <SectionHeader label="Comunidade" title="Ranking" />
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="Ranking indisponível"
          description="A organização optou por não exibir o ranking neste momento. Continue focando na sua evolução."
        />
      </div>
    );
  }

  const [individual, teams] = await Promise.all([getIndividualRanking(), getTeamRanking()]);
  const myEntry = individual.find((entry) => entry.userId === user.id);
  const showPositions = settings.rankingShowPositions;

  return (
    <div className="space-y-8">
      <SectionHeader
        label="Comunidade"
        title="Ranking"
        description="Uma referência de participação — não um critério de aprovação."
      />

      <Alert tone="info">
        O XP mede atividade e constância. A avaliação da LARP considera evolução,
        trabalho em equipe e persistência muito além dos pontos.
      </Alert>

      {myEntry && (
        <Card accent notched>
          <CardBody className="flex flex-wrap items-center gap-4">
            <Avatar name={myEntry.fullName} src={myEntry.avatarUrl} size="lg" ring />
            <div className="min-w-0 flex-1">
              <p className="label-tech">Sua posição</p>
              <p className="font-display text-xl font-semibold">
                {showPositions && `#${myEntry.position} · `}
                {formatNumber(myEntry.xp)} XP
              </p>
              <ProgressBar value={myEntry.progress} size="sm" className="mt-2 max-w-xs" />
              <p className="mt-1.5 text-xs text-ink-dim">
                {myEntry.progress}% da trilha · {myEntry.challengesApproved} desafios ·{" "}
                {myEntry.achievements} conquistas
              </p>
            </div>
          </CardBody>
        </Card>
      )}

      {/* ------------------------------------------------------------ equipes */}
      <section>
        <SectionHeader label={`${teams.length} equipes`} title="Ranking de equipes" />

        {teams.length > 0 ? (
          <div className="space-y-2.5">
            {teams.map((team, index) => (
              <Card key={team.id} accent={team.id === user.teamId}>
                <CardBody className="flex items-center gap-4 py-4">
                  {showPositions && (
                    <span
                      className={cn(
                        "w-7 shrink-0 text-center font-display text-lg font-bold tabular-nums",
                        MEDALS[index] ?? "text-ink-dim",
                      )}
                    >
                      {team.position}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <TeamChip name={team.name} color={team.color} className="font-medium" />
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-dim">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {team.memberCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Flag className="h-3 w-3" />
                        {team.challengesApproved} desafios
                      </span>
                      {team.cohortName && <span>{team.cohortName}</span>}
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-sm text-gold-400 tabular-nums">
                    {formatNumber(team.xp)} XP
                  </span>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState icon={<Users className="h-5 w-5" />} title="Nenhuma equipe criada ainda" />
        )}
      </section>

      {/* -------------------------------------------------------- individual */}
      <section>
        <SectionHeader label={`${individual.length} participantes`} title="Ranking individual" />

        {individual.length > 0 ? (
          <div className="space-y-2">
            {individual.map((entry, index) => (
              <Card key={entry.userId} accent={entry.userId === user.id}>
                <CardBody className="flex items-center gap-3 py-3">
                  {showPositions && (
                    <span
                      className={cn(
                        "w-6 shrink-0 text-center font-display font-bold tabular-nums",
                        MEDALS[index] ?? "text-ink-dim",
                      )}
                    >
                      {entry.position}
                    </span>
                  )}

                  <Avatar name={entry.fullName} src={entry.avatarUrl} size="sm" />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {entry.fullName}
                      {entry.userId === user.id && (
                        <span className="ml-1.5 text-xs text-gold-400">você</span>
                      )}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-ink-dim">
                      {entry.team && <TeamChip name={entry.team.name} color={entry.team.color} />}
                      <span className="inline-flex items-center gap-1">
                        <Award className="h-3 w-3" />
                        {entry.achievements}
                      </span>
                      <span>{entry.progress}% da trilha</span>
                    </div>
                  </div>

                  <Badge tone="gold" className="shrink-0">
                    {formatNumber(entry.xp)} XP
                  </Badge>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Trophy className="h-5 w-5" />}
            title="Ainda não há participantes no ranking"
          />
        )}
      </section>
    </div>
  );
}
