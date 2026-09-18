import { Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/admin/filters";
import { DeleteParticipantButton, StatusSelect } from "@/components/admin/people-forms";
import { Badge } from "@/components/ui/badge";
import { SectionHeader } from "@/components/ui/card";
import { Avatar, StatCard, Table, TableWrap, Td, Th, Tr, TeamChip } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { ProgressBar } from "@/components/ui/progress";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  APPLICATION_STATUS_LABELS,
  PARTICIPANT_STATUS_LABELS,
  type ApplicationStatus,
  type ParticipantStatus,
} from "@/lib/domain/enums";
import { hasPermission } from "@/lib/domain/roles";
import { formatNumber, formatRelative } from "@/lib/utils";
import { getSelectionRows } from "@/server/services/stats.service";

export const metadata: Metadata = { title: "Participantes" };

export default async function AdminParticipantsPage({
  searchParams,
}: PageProps<"/admin/participantes">) {
  const admin = await requirePermission("participants.view");
  const canManage = hasPermission(admin.role, "participants.manage");

  const params = await searchParams;
  const readString = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : undefined;

  const filters = {
    search: readString("q"),
    status: readString("status"),
    cohortId: readString("cohortId"),
    teamId: readString("teamId"),
    application: readString("application"),
    team: readString("team"),
    sort: readString("sort"),
    minSkill: readString("minSkill") ? Number(readString("minSkill")) : undefined,
    minAttendance: readString("minAttendance") ? Number(readString("minAttendance")) : undefined,
  };

  const [rows, cohorts, teams, lastLogins] = await Promise.all([
    getSelectionRows(filters),
    db.cohort.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.team.findMany({ orderBy: { code: "asc" }, select: { id: true, name: true } }),
    db.user.findMany({ where: { role: "PARTICIPANT" }, select: { id: true, lastLoginAt: true } }),
  ]);

  const loginMap = new Map(lastLogins.map((entry) => [entry.id, entry.lastLoginAt]));
  const withTeam = rows.filter((row) => row.team).length;
  const submitted = rows.filter((row) => row.applicationStatus === "SUBMITTED").length;

  const average = (values: number[]) =>
    values.length === 0 ? 0 : Math.round(values.reduce((a, b) => a + b, 0) / values.length);

  return (
    <div>
      <SectionHeader
        label={`${rows.length} participantes`}
        title="Participantes"
        description="Inscrição, evolução, frequência e situação no processo seletivo."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Listados" value={rows.length} />
        <StatCard
          label="Inscrição enviada"
          value={`${submitted}/${rows.length}`}
          tone={submitted < rows.length ? "warning" : "success"}
        />
        <StatCard label="Com equipe" value={withTeam} />
        <StatCard
          label="Progresso médio"
          value={`${average(rows.map((row) => row.progress))}%`}
          tone="gold"
        />
        <StatCard
          label="Frequência média"
          value={`${average(rows.map((row) => row.attendance))}%`}
          tone="gold"
        />
      </div>

      <FilterBar
        searchPlaceholder="Buscar por nome, e-mail ou usuário…"
        filters={[
          {
            name: "status",
            label: "Todos os status",
            options: (Object.keys(PARTICIPANT_STATUS_LABELS) as ParticipantStatus[]).map((key) => ({
              value: key,
              label: PARTICIPANT_STATUS_LABELS[key],
            })),
          },
          {
            name: "cohortId",
            label: "Todas as turmas",
            options: cohorts.map((cohort) => ({ value: cohort.id, label: cohort.name })),
          },
          {
            name: "teamId",
            label: "Todas as equipes",
            options: teams.map((team) => ({ value: team.id, label: team.name })),
          },
          {
            name: "application",
            label: "Inscrição",
            options: [
              { value: "SUBMITTED", label: "Enviada" },
              { value: "DRAFT", label: "Rascunho" },
              { value: "NONE", label: "Não preenchida" },
            ],
          },
          {
            name: "team",
            label: "Alocação",
            options: [
              { value: "WITH_TEAM", label: "Com equipe" },
              { value: "WITHOUT_TEAM", label: "Sem equipe" },
            ],
          },
          {
            name: "minSkill",
            label: "Conhecimento",
            options: [
              { value: "2", label: "Nível 2 ou mais" },
              { value: "3", label: "Nível 3 ou mais" },
              { value: "4", label: "Nível 4 ou mais" },
            ],
          },
          {
            name: "minAttendance",
            label: "Frequência",
            options: [
              { value: "50", label: "50% ou mais" },
              { value: "75", label: "75% ou mais" },
              { value: "100", label: "100%" },
            ],
          },
          {
            name: "sort",
            label: "Ordenar por nome",
            options: [
              { value: "progress", label: "Maior progresso" },
              { value: "xp", label: "Maior XP" },
              { value: "attendance", label: "Maior frequência" },
              { value: "skill", label: "Maior conhecimento" },
              { value: "evaluation", label: "Melhor avaliação" },
            ],
          },
        ]}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Nenhum participante encontrado"
          description="Ajuste os filtros ou aguarde novas inscrições."
        />
      ) : (
        <TableWrap>
          <Table className="min-w-[64rem]">
            <thead>
              <tr>
                <Th>Participante</Th>
                <Th>Inscrição</Th>
                <Th>Conhecimento</Th>
                <Th>Turma / Equipe</Th>
                <Th>Evolução</Th>
                <Th>Frequência</Th>
                <Th>XP</Th>
                <Th>Avaliação</Th>
                <Th>Status</Th>
                <Th>Último acesso</Th>
                {canManage && <Th className="text-right">Ações</Th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <Tr key={row.id}>
                  <Td>
                    <Link
                      href={`/admin/participantes/${row.id}`}
                      className="flex items-center gap-3 transition-opacity hover:opacity-80"
                    >
                      <Avatar name={row.fullName} src={row.avatarUrl} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{row.fullName}</span>
                        <span className="block truncate text-xs text-ink-dim">{row.email}</span>
                      </span>
                    </Link>
                  </Td>

                  <Td>
                    {row.applicationStatus ? (
                      <Badge tone={row.applicationStatus === "SUBMITTED" ? "success" : "warning"}>
                        {APPLICATION_STATUS_LABELS[row.applicationStatus as ApplicationStatus]}
                      </Badge>
                    ) : (
                      <Badge tone="danger">Não preenchida</Badge>
                    )}
                  </Td>

                  <Td>
                    {row.skill !== null ? (
                      <span className="font-mono text-sm text-ink">{row.skill.toFixed(1)}/5</span>
                    ) : (
                      <span className="text-xs text-ink-dim">—</span>
                    )}
                    {row.preferredShift && (
                      <span className="block text-xs text-ink-dim">{row.preferredShift}</span>
                    )}
                  </Td>

                  <Td className="text-xs whitespace-nowrap text-ink-muted">
                    {row.cohort?.name ?? "—"}
                    <br />
                    {row.team ? (
                      <TeamChip name={row.team.name} color={row.team.color} className="text-xs" />
                    ) : (
                      <span className="text-ink-dim">Sem equipe</span>
                    )}
                  </Td>

                  <Td className="min-w-28">
                    <div className="flex items-center gap-2">
                      <ProgressBar value={row.progress} size="sm" className="w-16" />
                      <span className="font-mono text-xs text-ink-muted">{row.progress}%</span>
                    </div>
                  </Td>

                  <Td className="min-w-28">
                    <div className="flex items-center gap-2">
                      <ProgressBar
                        value={row.attendance}
                        size="sm"
                        tone={row.attendance >= 75 ? "success" : "gold"}
                        className="w-16"
                      />
                      <span className="font-mono text-xs text-ink-muted">{row.attendance}%</span>
                    </div>
                  </Td>

                  <Td className="font-mono text-sm text-gold-400">{formatNumber(row.xp)}</Td>

                  <Td>
                    {row.evaluationAverage !== null ? (
                      <Badge tone="gold">{row.evaluationAverage.toFixed(1)}/5</Badge>
                    ) : (
                      <span className="text-xs text-ink-dim">—</span>
                    )}
                  </Td>

                  <Td>
                    {canManage ? (
                      <StatusSelect userId={row.id} status={row.status} />
                    ) : (
                      <Badge tone="neutral">
                        {PARTICIPANT_STATUS_LABELS[row.status as ParticipantStatus]}
                      </Badge>
                    )}
                  </Td>

                  <Td className="text-xs whitespace-nowrap text-ink-dim">
                    {loginMap.get(row.id) ? formatRelative(loginMap.get(row.id)!) : "Nunca"}
                  </Td>

                  {canManage && (
                    <Td>
                      <div className="flex justify-end">
                        <DeleteParticipantButton userId={row.id} fullName={row.fullName} />
                      </div>
                    </Td>
                  )}
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      )}
    </div>
  );
}
