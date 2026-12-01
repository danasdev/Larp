import { CircleHelp, Pencil, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";

import {
  DeleteQuestionButton,
  QuestionFormModal,
  type QuestionValues,
} from "@/components/admin/content-forms";
import { FilterBar } from "@/components/admin/filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_TONES,
  QUESTION_TYPE_LABELS,
  type Difficulty,
  type QuestionType,
} from "@/lib/domain/enums";

export const metadata: Metadata = { title: "Questões" };

export default async function AdminQuestionsPage({ searchParams }: PageProps<"/admin/questoes">) {
  await requirePermission("content.manage");

  const params = await searchParams;
  const moduleId = typeof params.moduleId === "string" ? params.moduleId : undefined;
  const type = typeof params.type === "string" ? params.type : undefined;
  const search = typeof params.q === "string" ? params.q : undefined;

  const [modules, questions] = await Promise.all([
    db.module.findMany({ orderBy: { order: "asc" }, select: { id: true, code: true, title: true } }),
    db.question.findMany({
      where: {
        ...(moduleId ? { moduleId } : {}),
        ...(type ? { type } : {}),
        ...(search ? { prompt: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
      include: {
        module: { select: { code: true, title: true } },
        options: { orderBy: { order: "asc" } },
        _count: { select: { attempts: true } },
      },
    }),
  ]);

  const toValues = (question: (typeof questions)[number]): QuestionValues => ({
    id: question.id,
    moduleId: question.moduleId,
    lessonId: question.lessonId,
    type: question.type,
    prompt: question.prompt,
    explanation: question.explanation,
    difficulty: question.difficulty,
    xpReward: question.xpReward,
    order: question.order,
    published: question.published,
    correctBoolean: question.correctBoolean,
    acceptedAnswers: question.acceptedAnswers,
    options: question.options.map((option) => ({
      id: option.id,
      text: option.text,
      isCorrect: option.isCorrect,
    })),
  });

  return (
    <div>
      <SectionHeader
        label={`${questions.length} questões`}
        title="Questões de revisão"
        description="Múltipla escolha, verdadeiro/falso e resposta curta."
        action={
          <QuestionFormModal
            modules={modules}
            defaultModuleId={moduleId}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Nova questão
              </Button>
            }
          />
        }
      />

      <FilterBar
        searchPlaceholder="Buscar no enunciado…"
        filters={[
          {
            name: "moduleId",
            label: "Todos os módulos",
            options: modules.map((module) => ({
              value: module.id,
              label: `${module.code} — ${module.title}`,
            })),
          },
          {
            name: "type",
            label: "Todos os tipos",
            options: (Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((key) => ({
              value: key,
              label: QUESTION_TYPE_LABELS[key],
            })),
          },
        ]}
      />

      {questions.length === 0 ? (
        <EmptyState
          icon={<CircleHelp className="h-5 w-5" />}
          title="Nenhuma questão encontrada"
          description="Cadastre questões para reforçar o conteúdo de cada módulo."
        />
      ) : (
        <div className="space-y-3">
          {questions.map((question) => (
            <Card key={question.id}>
              <CardBody>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <Badge tone="neutral">
                        <span className="font-mono">{question.module.code}</span>
                      </Badge>
                      <Badge tone="info">
                        {QUESTION_TYPE_LABELS[question.type as QuestionType]}
                      </Badge>
                      <Badge tone={DIFFICULTY_TONES[question.difficulty as Difficulty] ?? "neutral"}>
                        {DIFFICULTY_LABELS[question.difficulty as Difficulty]}
                      </Badge>
                      <Badge tone="gold">+{question.xpReward} XP</Badge>
                      {!question.published && <Badge tone="muted">Rascunho</Badge>}
                    </div>

                    <p className="text-sm text-ink">{question.prompt}</p>

                    {question.options.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {question.options.map((option) => (
                          <li
                            key={option.id}
                            className={`text-xs ${
                              option.isCorrect ? "text-success" : "text-ink-dim"
                            }`}
                          >
                            {option.isCorrect ? "✓" : "·"} {option.text}
                          </li>
                        ))}
                      </ul>
                    )}

                    {question.type === "TRUE_FALSE" && (
                      <p className="mt-2 text-xs text-success">
                        Resposta: {question.correctBoolean ? "Verdadeiro" : "Falso"}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-ink-dim">
                      {question._count.attempts} tentativa(s) registrada(s)
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <QuestionFormModal
                      question={toValues(question)}
                      modules={modules}
                      trigger={
                        <Button variant="ghost" size="sm" title="Editar">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      }
                    />
                    <DeleteQuestionButton
                      questionId={question.id}
                      trigger={<Trash2 className="h-3.5 w-3.5" />}
                    />
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
