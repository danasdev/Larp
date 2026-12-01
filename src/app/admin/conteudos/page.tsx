import { BookOpen, Paperclip, Pencil, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";

import { FilterBar } from "@/components/admin/filters";
import {
  DeleteLessonButton,
  DeleteMaterialButton,
  LessonFormModal,
  MaterialFormModal,
  type LessonValues,
  type MaterialValues,
} from "@/components/admin/content-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { MATERIAL_TYPE_LABELS, type MaterialType } from "@/lib/domain/enums";
import { truncate } from "@/lib/utils";

export const metadata: Metadata = { title: "Conteúdos" };

export default async function AdminLessonsPage({ searchParams }: PageProps<"/admin/conteudos">) {
  await requirePermission("content.manage");

  const params = await searchParams;
  const moduleId = typeof params.moduleId === "string" ? params.moduleId : undefined;
  const search = typeof params.q === "string" ? params.q : undefined;

  const [modules, lessons, materials] = await Promise.all([
    db.module.findMany({
      orderBy: { order: "asc" },
      select: { id: true, code: true, title: true },
    }),
    db.lesson.findMany({
      where: {
        ...(moduleId ? { moduleId } : {}),
        ...(search ? { title: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
      include: {
        module: { select: { code: true, title: true } },
        _count: { select: { materials: true } },
      },
    }),
    db.material.findMany({
      where: moduleId ? { OR: [{ moduleId }, { lesson: { moduleId } }] } : {},
      orderBy: { createdAt: "desc" },
      include: {
        module: { select: { code: true } },
        lesson: { select: { title: true } },
      },
    }),
  ]);

  const lessonOptions = await db.lesson.findMany({
    orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
    select: { id: true, title: true, moduleId: true },
  });

  const toLessonValues = (lesson: (typeof lessons)[number]): LessonValues => ({
    id: lesson.id,
    moduleId: lesson.moduleId,
    title: lesson.title,
    summary: lesson.summary,
    content: lesson.content,
    order: lesson.order,
    xpReward: lesson.xpReward,
    estimatedMinutes: lesson.estimatedMinutes,
    published: lesson.published,
  });

  const toMaterialValues = (material: (typeof materials)[number]): MaterialValues => ({
    id: material.id,
    moduleId: material.moduleId,
    lessonId: material.lessonId,
    type: material.type,
    title: material.title,
    description: material.description,
    url: material.url,
    fileId: material.fileId,
    content: material.content,
    language: material.language,
    order: material.order,
  });

  return (
    <div className="space-y-10">
      <section>
        <SectionHeader
          label={`${lessons.length} conteúdos`}
          title="Conteúdos"
          description="Aulas e textos que compõem cada módulo da trilha."
          action={
            <LessonFormModal
              modules={modules}
              defaultModuleId={moduleId}
              trigger={
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Novo conteúdo
                </Button>
              }
            />
          }
        />

        <FilterBar
          searchPlaceholder="Buscar conteúdo…"
          filters={[
            {
              name: "moduleId",
              label: "Todos os módulos",
              options: modules.map((module) => ({
                value: module.id,
                label: `${module.code} — ${module.title}`,
              })),
            },
          ]}
        />

        {lessons.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="Nenhum conteúdo encontrado"
            description="Crie o primeiro conteúdo para este módulo."
          />
        ) : (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Conteúdo</Th>
                  <Th>Módulo</Th>
                  <Th>Materiais</Th>
                  <Th>XP</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Ações</Th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((lesson) => (
                  <Tr key={lesson.id}>
                    <Td>
                      <p className="font-medium text-ink">{lesson.title}</p>
                      {lesson.summary && (
                        <p className="max-w-md truncate text-xs text-ink-dim">{lesson.summary}</p>
                      )}
                    </Td>
                    <Td className="text-xs whitespace-nowrap text-ink-muted">
                      <span className="font-mono text-gold-600">{lesson.module.code}</span>{" "}
                      {lesson.module.title}
                    </Td>
                    <Td className="text-sm text-ink-muted">{lesson._count.materials}</Td>
                    <Td className="font-mono text-sm text-gold-400">{lesson.xpReward}</Td>
                    <Td>
                      <Badge tone={lesson.published ? "success" : "muted"}>
                        {lesson.published ? "Publicado" : "Rascunho"}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5">
                        <LessonFormModal
                          lesson={toLessonValues(lesson)}
                          modules={modules}
                          trigger={
                            <Button variant="ghost" size="sm" title="Editar">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          }
                        />
                        <DeleteLessonButton
                          lessonId={lesson.id}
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
      </section>

      <section>
        <SectionHeader
          label={`${materials.length} materiais`}
          title="Materiais de estudo"
          description="Vídeos, PDFs, links, imagens e trechos de código."
          action={
            <MaterialFormModal
              modules={modules}
              lessons={lessonOptions}
              trigger={
                <Button size="sm" variant="secondary">
                  <Plus className="h-4 w-4" />
                  Novo material
                </Button>
              }
            />
          }
        />

        {materials.length === 0 ? (
          <EmptyState
            icon={<Paperclip className="h-5 w-5" />}
            title="Nenhum material cadastrado"
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((material) => (
              <Card key={material.id}>
                <CardBody className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Badge tone="neutral">
                      {MATERIAL_TYPE_LABELS[material.type as MaterialType] ?? material.type}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <MaterialFormModal
                        material={toMaterialValues(material)}
                        modules={modules}
                        lessons={lessonOptions}
                        trigger={
                          <Button variant="ghost" size="sm" title="Editar">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                      <DeleteMaterialButton
                        materialId={material.id}
                        trigger={<Trash2 className="h-3.5 w-3.5" />}
                      />
                    </div>
                  </div>

                  <p className="mt-2 font-medium text-ink">{material.title}</p>

                  {material.description && (
                    <p className="mt-1 text-sm text-ink-muted">{material.description}</p>
                  )}

                  <p className="mt-auto pt-3 text-xs text-ink-dim">
                    {material.module
                      ? `Módulo ${material.module.code}`
                      : material.lesson
                        ? truncate(material.lesson.title, 40)
                        : "Sem vínculo"}
                  </p>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
