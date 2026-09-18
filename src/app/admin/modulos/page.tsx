import { Eye, EyeOff, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";

import {
  DeleteModuleButton,
  ModuleFormModal,
  type ModuleValues,
} from "@/components/admin/content-forms";
import { ActionButton } from "@/components/ui/action-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/card";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { UNLOCK_RULE_LABELS, type UnlockRule } from "@/lib/domain/enums";
import { toggleModulePublishedAction } from "@/server/actions/admin.content.actions";

export const metadata: Metadata = { title: "Módulos" };

export default async function AdminModulesPage() {
  await requirePermission("content.manage");

  const modules = await db.module.findMany({
    orderBy: { order: "asc" },
    include: {
      _count: { select: { lessons: true, questions: true, challenges: true, materials: true } },
    },
  });

  const toValues = (module: (typeof modules)[number]): ModuleValues => ({
    id: module.id,
    code: module.code,
    title: module.title,
    summary: module.summary,
    objective: module.objective,
    description: module.description,
    icon: module.icon,
    color: module.color,
    order: module.order,
    xpReward: module.xpReward,
    estimatedMinutes: module.estimatedMinutes,
    unlockRule: module.unlockRule,
    published: module.published,
  });

  return (
    <div>
      <SectionHeader
        label={`${modules.length} módulos`}
        title="Módulos da trilha"
        description="A ordem define a sequência de liberação para os participantes."
        action={
          <ModuleFormModal
            nextOrder={modules.length + 1}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Novo módulo
              </Button>
            }
          />
        }
      />

      {modules.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="Nenhum módulo criado"
          description="Comece criando o primeiro módulo da trilha."
        />
      ) : (
        <TableWrap>
          <Table>
            <thead>
              <tr>
                <Th>Módulo</Th>
                <Th>Conteúdo</Th>
                <Th>Liberação</Th>
                <Th>XP</Th>
                <Th>Status</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {modules.map((module) => (
                <Tr key={module.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-overlay"
                        style={{ color: module.color }}
                      >
                        <Icon name={module.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-ink">
                          <span className="font-mono text-gold-600">{module.code}</span>{" "}
                          {module.title}
                        </p>
                        {module.summary && (
                          <p className="max-w-md truncate text-xs text-ink-dim">{module.summary}</p>
                        )}
                      </div>
                    </div>
                  </Td>

                  <Td className="text-xs whitespace-nowrap text-ink-muted">
                    {module._count.lessons} conteúdos
                    <br />
                    {module._count.questions} questões · {module._count.challenges} desafios
                  </Td>

                  <Td className="text-xs text-ink-muted">
                    {UNLOCK_RULE_LABELS[module.unlockRule as UnlockRule]}
                  </Td>

                  <Td className="font-mono text-sm text-gold-400">{module.xpReward}</Td>

                  <Td>
                    <Badge tone={module.published ? "success" : "muted"}>
                      {module.published ? "Publicado" : "Rascunho"}
                    </Badge>
                  </Td>

                  <Td>
                    <div className="flex items-center justify-end gap-1.5">
                      <ActionButton
                        action={toggleModulePublishedAction.bind(
                          null,
                          module.id,
                          !module.published,
                        )}
                        variant="ghost"
                        size="sm"
                        title={module.published ? "Despublicar" : "Publicar"}
                      >
                        {module.published ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </ActionButton>

                      <ModuleFormModal
                        module={toValues(module)}
                        trigger={
                          <Button variant="ghost" size="sm" title="Editar">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />

                      <DeleteModuleButton
                        moduleId={module.id}
                        trigger={<Trash2 className="h-3.5 w-3.5" />}
                      />
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      )}
    </div>
  );
}
