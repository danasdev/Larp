"use client";

import { CircleCheck, CircleX, Lightbulb, RotateCcw } from "lucide-react";
import { useActionState, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Input, RadioCard } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { DIFFICULTY_LABELS, DIFFICULTY_TONES, type Difficulty } from "@/lib/domain/enums";
import { cn } from "@/lib/utils";
import { answerQuestionAction } from "@/server/actions/participant.actions";
import { IDLE } from "@/lib/form-state";

export type QuestionView = {
  id: string;
  type: string;
  prompt: string;
  difficulty: string;
  xpReward: number;
  explanation: string | null;
  options: { id: string; text: string; isCorrect?: boolean }[];
  solved: boolean;
  attempts: number;
};

type Feedback = {
  isCorrect: boolean;
  explanation: string | null;
  xpAwarded: number;
  correctOptionId: string | null;
  attemptNumber: number;
};

export function QuestionCard({ question, index }: { question: QuestionView; index: number }) {
  const [state, formAction] = useActionState(answerQuestionAction, IDLE);
  const [retryKey, setRetryKey] = useState(0);

  const feedback =
    state.status === "success" && state.data ? (state.data as Feedback) : null;

  // Já resolvida antes desta sessão, ou acertada agora.
  const solved = question.solved || feedback?.isCorrect === true;
  const showResult = feedback !== null;
  const explanation = feedback?.explanation ?? (question.solved ? question.explanation : null);

  return (
    <Card
      accent={solved}
      className={cn("transition-colors", showResult && !feedback.isCorrect && "border-warning/35")}
    >
      <CardBody>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[0.625rem]",
                solved
                  ? "border-success/40 bg-success/12 text-success"
                  : "border-line bg-overlay text-ink-dim",
              )}
            >
              {solved ? <CircleCheck className="h-3.5 w-3.5" /> : String(index + 1).padStart(2, "0")}
            </span>
            <p className="min-w-0 text-sm leading-relaxed text-ink">{question.prompt}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Badge tone={DIFFICULTY_TONES[question.difficulty as Difficulty] ?? "neutral"}>
              {DIFFICULTY_LABELS[question.difficulty as Difficulty] ?? question.difficulty}
            </Badge>
            {question.xpReward > 0 && <Badge tone="gold">+{question.xpReward} XP</Badge>}
          </div>
        </div>

        {solved ? (
          <div className="mt-4 space-y-3">
            <p className="inline-flex items-center gap-2 text-sm text-success">
              <CircleCheck className="h-4 w-4" />
              Questão concluída
              {feedback?.xpAwarded ? ` — +${feedback.xpAwarded} XP` : ""}
            </p>

            {question.type === "MULTIPLE_CHOICE" && (
              <ul className="space-y-1.5">
                {question.options.map((option) => (
                  <li
                    key={option.id}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm",
                      option.isCorrect || option.id === feedback?.correctOptionId
                        ? "border-success/35 bg-success/8 text-ink"
                        : "border-line text-ink-muted",
                    )}
                  >
                    {option.text}
                  </li>
                ))}
              </ul>
            )}

            {explanation && (
              <div className="flex gap-2.5 rounded-lg border border-line bg-void p-3 text-sm text-ink-muted">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
                <p>{explanation}</p>
              </div>
            )}
          </div>
        ) : (
          <form action={formAction} key={retryKey} className="mt-4 space-y-3">
            <input type="hidden" name="questionId" value={question.id} />

            {question.type === "MULTIPLE_CHOICE" && (
              <div className="space-y-2">
                {question.options.map((option) => (
                  <RadioCard
                    key={option.id}
                    name="optionId"
                    value={option.id}
                    label={option.text}
                    required
                  />
                ))}
              </div>
            )}

            {question.type === "TRUE_FALSE" && (
              <div className="grid gap-2 sm:grid-cols-2">
                <RadioCard name="answerBoolean" value="true" label="Verdadeiro" required />
                <RadioCard name="answerBoolean" value="false" label="Falso" required />
              </div>
            )}

            {question.type === "SHORT_ANSWER" && (
              <Input name="answerText" placeholder="Sua resposta" required autoComplete="off" />
            )}

            {showResult && !feedback.isCorrect && (
              <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/8 p-3 text-sm">
                <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <div>
                  <p className="font-medium text-warning">Não foi dessa vez.</p>
                  <p className="mt-0.5 text-ink-muted">
                    Revise o conteúdo do módulo e tente novamente — todas as tentativas ficam
                    registradas na sua evolução.
                  </p>
                </div>
              </div>
            )}

            {state.status === "error" && (
              <p className="text-xs text-danger" role="alert">
                {state.message}
              </p>
            )}

            <div className="flex items-center gap-2">
              <SubmitButton size="sm" pendingLabel="Verificando…">
                Responder
              </SubmitButton>

              {showResult && !feedback.isCorrect && (
                <button
                  type="button"
                  onClick={() => setRetryKey((key) => key + 1)}
                  className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-gold-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Limpar e tentar de novo
                </button>
              )}

              {question.attempts > 0 && (
                <span className="ml-auto text-xs text-ink-dim">
                  {question.attempts} tentativa{question.attempts > 1 ? "s" : ""}
                </span>
              )}
            </div>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
