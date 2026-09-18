"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { FormModal, type FieldErrors } from "@/components/admin/form-modal";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { FileInput } from "@/components/ui/file-input";
import { Checkbox, Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { ICON_KEYS } from "@/components/ui/icon";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  MATERIAL_TYPES,
  MATERIAL_TYPE_LABELS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  UNLOCK_RULES,
  UNLOCK_RULE_LABELS,
} from "@/lib/domain/enums";
import type { FormState } from "@/lib/form-state";
import { parseStringList } from "@/lib/json";
import {
  deleteLessonAction,
  deleteMaterialAction,
  deleteModuleAction,
  deleteQuestionAction,
  saveLessonAction,
  saveMaterialAction,
  saveModuleAction,
  saveQuestionAction,
} from "@/server/actions/admin.content.actions";

export type ModuleOption = { id: string; code: string; title: string };
export type LessonOption = { id: string; title: string; moduleId: string };

// ---------------------------------------------------------------- módulos

export type ModuleValues = {
  id: string;
  code: string;
  title: string;
  summary: string | null;
  objective: string | null;
  description: string | null;
  icon: string;
  color: string;
  order: number;
  xpReward: number;
  estimatedMinutes: number;
  unlockRule: string;
  published: boolean;
};

export function ModuleFormModal({
  trigger,
  module,
  nextOrder,
}: {
  trigger: ReactNode;
  module?: ModuleValues;
  nextOrder?: number;
}) {
  return (
    <FormModal
      trigger={trigger}
      title={module ? "Editar módulo" : "Novo módulo"}
      description="Módulos formam a trilha do bootcamp e liberam uns aos outros."
      action={saveModuleAction.bind(null, module?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <FormGrid>
            <Field label="Código" htmlFor="code" hint="Ex.: 01" error={errors?.code} required>
              <Input id="code" name="code" defaultValue={module?.code ?? ""} required />
            </Field>

            <Field label="Ordem" htmlFor="order" error={errors?.order} required>
              <Input
                id="order"
                name="order"
                type="number"
                min={1}
                defaultValue={module?.order ?? nextOrder ?? 1}
                required
              />
            </Field>
          </FormGrid>

          <Field label="Título" htmlFor="title" error={errors?.title} required>
            <Input id="title" name="title" defaultValue={module?.title ?? ""} required />
          </Field>

          <Field label="Resumo" htmlFor="summary" error={errors?.summary}>
            <Input id="summary" name="summary" defaultValue={module?.summary ?? ""} />
          </Field>

          <Field label="Objetivo" htmlFor="objective" error={errors?.objective}>
            <Textarea
              id="objective"
              name="objective"
              rows={2}
              defaultValue={module?.objective ?? ""}
            />
          </Field>

          <Field label="Descrição" htmlFor="description" error={errors?.description}>
            <Textarea
              id="description"
              name="description"
              rows={4}
              defaultValue={module?.description ?? ""}
            />
          </Field>

          <FormGrid>
            <Field label="Ícone" htmlFor="icon" error={errors?.icon}>
              <Select id="icon" name="icon" defaultValue={module?.icon ?? "cpu"}>
                {ICON_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Cor" htmlFor="color" error={errors?.color}>
              <Input
                id="color"
                name="color"
                type="color"
                defaultValue={module?.color ?? "#F5B301"}
                className="h-10 p-1"
              />
            </Field>
          </FormGrid>

          <FormGrid>
            <Field label="XP ao concluir" htmlFor="xpReward" error={errors?.xpReward}>
              <Input
                id="xpReward"
                name="xpReward"
                type="number"
                min={0}
                defaultValue={module?.xpReward ?? 100}
              />
            </Field>

            <Field label="Duração estimada (min)" htmlFor="estimatedMinutes">
              <Input
                id="estimatedMinutes"
                name="estimatedMinutes"
                type="number"
                min={0}
                defaultValue={module?.estimatedMinutes ?? 0}
              />
            </Field>
          </FormGrid>

          <Field label="Regra de liberação" htmlFor="unlockRule" error={errors?.unlockRule}>
            <Select id="unlockRule" name="unlockRule" defaultValue={module?.unlockRule ?? "SEQUENTIAL"}>
              {UNLOCK_RULES.map((rule) => (
                <option key={rule} value={rule}>
                  {UNLOCK_RULE_LABELS[rule]}
                </option>
              ))}
            </Select>
          </Field>

          <Checkbox
            name="published"
            label="Publicado"
            description="Módulos não publicados ficam invisíveis para os participantes."
            defaultChecked={module?.published ?? false}
          />
        </>
      )}
    </FormModal>
  );
}

export function DeleteModuleButton({ moduleId, trigger }: { moduleId: string; trigger: ReactNode }) {
  return <DeleteAction action={() => deleteModuleAction(moduleId)} trigger={trigger} />;
}

// ------------------------------------------------------------------ aulas

export type LessonValues = {
  id: string;
  moduleId: string;
  title: string;
  summary: string | null;
  content: string | null;
  order: number;
  xpReward: number;
  estimatedMinutes: number;
  published: boolean;
};

export function LessonFormModal({
  trigger,
  lesson,
  modules,
  defaultModuleId,
}: {
  trigger: ReactNode;
  lesson?: LessonValues;
  modules: ModuleOption[];
  defaultModuleId?: string;
}) {
  return (
    <FormModal
      trigger={trigger}
      title={lesson ? "Editar conteúdo" : "Novo conteúdo"}
      description="O texto aceita Markdown simples: ## título, **negrito**, listas, ``` código."
      action={saveLessonAction.bind(null, lesson?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <Field label="Módulo" htmlFor="moduleId" error={errors?.moduleId} required>
            <Select
              id="moduleId"
              name="moduleId"
              defaultValue={lesson?.moduleId ?? defaultModuleId ?? ""}
              required
            >
              <option value="">Selecione</option>
              {modules.map((module) => (
                <option key={module.id} value={module.id}>
                  {module.code} — {module.title}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Título" htmlFor="lessonTitle" error={errors?.title} required>
            <Input id="lessonTitle" name="title" defaultValue={lesson?.title ?? ""} required />
          </Field>

          <Field label="Resumo" htmlFor="lessonSummary" error={errors?.summary}>
            <Input id="lessonSummary" name="summary" defaultValue={lesson?.summary ?? ""} />
          </Field>

          <Field label="Conteúdo (Markdown)" htmlFor="content" error={errors?.content}>
            <Textarea
              id="content"
              name="content"
              rows={12}
              defaultValue={lesson?.content ?? ""}
              className="font-mono text-xs"
            />
          </Field>

          <FormGrid className="sm:grid-cols-3">
            <Field label="Ordem" htmlFor="lessonOrder">
              <Input
                id="lessonOrder"
                name="order"
                type="number"
                min={0}
                defaultValue={lesson?.order ?? 0}
              />
            </Field>

            <Field label="XP" htmlFor="lessonXp">
              <Input
                id="lessonXp"
                name="xpReward"
                type="number"
                min={0}
                defaultValue={lesson?.xpReward ?? 20}
              />
            </Field>

            <Field label="Minutos" htmlFor="lessonMinutes">
              <Input
                id="lessonMinutes"
                name="estimatedMinutes"
                type="number"
                min={0}
                defaultValue={lesson?.estimatedMinutes ?? 10}
              />
            </Field>
          </FormGrid>

          <Checkbox name="published" label="Publicado" defaultChecked={lesson?.published ?? true} />
        </>
      )}
    </FormModal>
  );
}

export function DeleteLessonButton({ lessonId, trigger }: { lessonId: string; trigger: ReactNode }) {
  return <DeleteAction action={() => deleteLessonAction(lessonId)} trigger={trigger} />;
}

// -------------------------------------------------------------- materiais

export type MaterialValues = {
  id: string;
  moduleId: string | null;
  lessonId: string | null;
  type: string;
  title: string;
  description: string | null;
  url: string | null;
  fileId: string | null;
  content: string | null;
  language: string | null;
  order: number;
};

export function MaterialFormModal({
  trigger,
  material,
  modules,
  lessons,
}: {
  trigger: ReactNode;
  material?: MaterialValues;
  modules: ModuleOption[];
  lessons: LessonOption[];
}) {
  const [type, setType] = useState(material?.type ?? "LINK");
  const isInline = type === "TEXT" || type === "CODE";

  return (
    <FormModal
      trigger={trigger}
      title={material ? "Editar material" : "Novo material"}
      description="Anexe a um módulo ou diretamente a um conteúdo."
      action={saveMaterialAction.bind(null, material?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <Field label="Tipo" htmlFor="materialType" error={errors?.type} required>
            <Select
              id="materialType"
              name="type"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              {MATERIAL_TYPES.map((option) => (
                <option key={option} value={option}>
                  {MATERIAL_TYPE_LABELS[option]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Título" htmlFor="materialTitle" error={errors?.title} required>
            <Input id="materialTitle" name="title" defaultValue={material?.title ?? ""} required />
          </Field>

          <Field label="Descrição" htmlFor="materialDescription">
            <Input
              id="materialDescription"
              name="description"
              defaultValue={material?.description ?? ""}
            />
          </Field>

          {isInline ? (
            <Field label="Conteúdo" htmlFor="materialContent" error={errors?.content} required>
              <Textarea
                id="materialContent"
                name="content"
                rows={8}
                defaultValue={material?.content ?? ""}
                className="font-mono text-xs"
                required
              />
            </Field>
          ) : (
            <Field
              label="Arquivo ou endereço"
              error={errors?.url ?? errors?.materialFile}
              hint="Envie o arquivo do computador ou informe um endereço externo."
              required
            >
              <div className="space-y-3">
                {material?.fileId && (
                  <p className="rounded-lg border border-line bg-void px-3 py-2 text-xs text-ink-muted">
                    Já existe um arquivo anexado. Enviar outro substitui o atual.
                  </p>
                )}

                <FileInput
                  name="materialFile"
                  scope="MATERIAL"
                  label="Enviar arquivo do computador"
                />

                <Input
                  id="materialUrl"
                  name="url"
                  type="url"
                  defaultValue={material?.fileId ? "" : (material?.url ?? "")}
                  placeholder="…ou cole um endereço: https://"
                  aria-label="Endereço do material"
                />
              </div>
            </Field>
          )}

          <FormGrid>
            <Field label="Vincular ao módulo" htmlFor="materialModule" error={errors?.moduleId}>
              <Select id="materialModule" name="moduleId" defaultValue={material?.moduleId ?? ""}>
                <option value="">Nenhum</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.code} — {module.title}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Ou ao conteúdo" htmlFor="materialLesson">
              <Select id="materialLesson" name="lessonId" defaultValue={material?.lessonId ?? ""}>
                <option value="">Nenhum</option>
                {lessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lesson.title}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <FormGrid>
            <Field label="Linguagem (código)" htmlFor="materialLanguage">
              <Input
                id="materialLanguage"
                name="language"
                defaultValue={material?.language ?? ""}
                placeholder="cpp, python…"
              />
            </Field>

            <Field label="Ordem" htmlFor="materialOrder">
              <Input
                id="materialOrder"
                name="order"
                type="number"
                min={0}
                defaultValue={material?.order ?? 0}
              />
            </Field>
          </FormGrid>
        </>
      )}
    </FormModal>
  );
}

export function DeleteMaterialButton({
  materialId,
  trigger,
}: {
  materialId: string;
  trigger: ReactNode;
}) {
  return <DeleteAction action={() => deleteMaterialAction(materialId)} trigger={trigger} />;
}

// --------------------------------------------------------------- questões

export type QuestionValues = {
  id: string;
  moduleId: string;
  lessonId: string | null;
  type: string;
  prompt: string;
  explanation: string | null;
  difficulty: string;
  xpReward: number;
  order: number;
  published: boolean;
  correctBoolean: boolean | null;
  acceptedAnswers: string | null;
  options: { id: string; text: string; isCorrect: boolean }[];
};

export function QuestionFormModal({
  trigger,
  question,
  modules,
  defaultModuleId,
}: {
  trigger: ReactNode;
  question?: QuestionValues;
  modules: ModuleOption[];
  defaultModuleId?: string;
}) {
  const [type, setType] = useState(question?.type ?? "MULTIPLE_CHOICE");
  const [options, setOptions] = useState<string[]>(
    question?.options.length ? question.options.map((option) => option.text) : ["", ""],
  );
  const [correct, setCorrect] = useState(
    Math.max(0, question?.options.findIndex((option) => option.isCorrect) ?? 0),
  );

  const accepted = parseStringList(question?.acceptedAnswers).join("\n");

  return (
    <FormModal
      trigger={trigger}
      title={question ? "Editar questão" : "Nova questão"}
      action={saveQuestionAction.bind(null, question?.id ?? null)}
      size="lg"
    >
      {(errors: FieldErrors) => (
        <>
          <FormGrid>
            <Field label="Módulo" htmlFor="questionModule" error={errors?.moduleId} required>
              <Select
                id="questionModule"
                name="moduleId"
                defaultValue={question?.moduleId ?? defaultModuleId ?? ""}
                required
              >
                <option value="">Selecione</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.code} — {module.title}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Tipo" htmlFor="questionType" error={errors?.type} required>
              <Select
                id="questionType"
                name="type"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                {QUESTION_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {QUESTION_TYPE_LABELS[option]}
                  </option>
                ))}
              </Select>
            </Field>
          </FormGrid>

          <Field label="Enunciado" htmlFor="prompt" error={errors?.prompt} required>
            <Textarea id="prompt" name="prompt" rows={3} defaultValue={question?.prompt ?? ""} required />
          </Field>

          {type === "MULTIPLE_CHOICE" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink">Alternativas</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setOptions((current) => [...current, ""])}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </Button>
              </div>

              {errors?.options && <p className="text-xs text-danger">{errors.options[0]}</p>}
              {errors?.correctOption && (
                <p className="text-xs text-danger">{errors.correctOption[0]}</p>
              )}

              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOption"
                    value={index}
                    checked={correct === index}
                    onChange={() => setCorrect(index)}
                    className="h-4 w-4 shrink-0 accent-gold-500"
                    aria-label={`Alternativa ${index + 1} é a correta`}
                  />
                  <Input
                    name="options"
                    value={option}
                    onChange={(event) =>
                      setOptions((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? event.target.value : item,
                        ),
                      )
                    }
                    placeholder={`Alternativa ${index + 1}`}
                    className="flex-1"
                  />
                  {options.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setOptions((current) => current.filter((_, i) => i !== index));
                        setCorrect((value) => (value >= index && value > 0 ? value - 1 : value));
                      }}
                      aria-label="Remover alternativa"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              <p className="text-xs text-ink-dim">
                Marque o círculo à esquerda da alternativa correta.
              </p>
            </div>
          )}

          {type === "TRUE_FALSE" && (
            <Field
              label="Resposta correta"
              htmlFor="correctBoolean"
              error={errors?.correctBoolean}
              required
            >
              <Select
                id="correctBoolean"
                name="correctBoolean"
                defaultValue={
                  question?.correctBoolean === null || question?.correctBoolean === undefined
                    ? "true"
                    : String(question.correctBoolean)
                }
              >
                <option value="true">Verdadeiro</option>
                <option value="false">Falso</option>
              </Select>
            </Field>
          )}

          {type === "SHORT_ANSWER" && (
            <Field
              label="Respostas aceitas"
              htmlFor="acceptedAnswers"
              hint="Uma por linha. A comparação ignora acentos e maiúsculas."
              error={errors?.acceptedAnswers}
              required
            >
              <Textarea
                id="acceptedAnswers"
                name="acceptedAnswers"
                rows={4}
                defaultValue={accepted}
                required
              />
            </Field>
          )}

          <Field
            label="Explicação"
            htmlFor="explanation"
            hint="Exibida ao participante após acertar."
            error={errors?.explanation}
          >
            <Textarea
              id="explanation"
              name="explanation"
              rows={3}
              defaultValue={question?.explanation ?? ""}
            />
          </Field>

          <FormGrid className="sm:grid-cols-3">
            <Field label="Dificuldade" htmlFor="difficulty">
              <Select id="difficulty" name="difficulty" defaultValue={question?.difficulty ?? "EASY"}>
                {DIFFICULTIES.map((option) => (
                  <option key={option} value={option}>
                    {DIFFICULTY_LABELS[option]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="XP" htmlFor="questionXp">
              <Input
                id="questionXp"
                name="xpReward"
                type="number"
                min={0}
                defaultValue={question?.xpReward ?? 10}
              />
            </Field>

            <Field label="Ordem" htmlFor="questionOrder">
              <Input
                id="questionOrder"
                name="order"
                type="number"
                min={0}
                defaultValue={question?.order ?? 0}
              />
            </Field>
          </FormGrid>

          <Checkbox name="published" label="Publicada" defaultChecked={question?.published ?? true} />
        </>
      )}
    </FormModal>
  );
}

export function DeleteQuestionButton({
  questionId,
  trigger,
}: {
  questionId: string;
  trigger: ReactNode;
}) {
  return <DeleteAction action={() => deleteQuestionAction(questionId)} trigger={trigger} />;
}

// ------------------------------------------------------------------ apoio

function DeleteAction({
  action,
  trigger,
}: {
  action: () => Promise<FormState>;
  trigger: ReactNode;
}) {
  return (
    <ActionButton
      action={action}
      variant="danger"
      size="sm"
      confirm="Tem certeza? Esta ação não pode ser desfeita."
    >
      {trigger}
    </ActionButton>
  );
}
