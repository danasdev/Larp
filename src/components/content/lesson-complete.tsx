"use client";

import { CircleCheck, Undo2 } from "lucide-react";
import { useState, useTransition } from "react";

import { GearSpinner } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { markLessonAction } from "@/server/actions/participant.actions";

/**
 * Marca/desmarca a conclusão de um conteúdo.
 * O estado é otimista, mas reverte se a ação falhar.
 */
export function LessonCompleteButton({
  lessonId,
  completed,
  xpReward,
}: {
  lessonId: string;
  completed: boolean;
  xpReward: number;
}) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(completed);
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    const next = !done;
    setDone(next);
    setError(null);

    startTransition(async () => {
      const result = await markLessonAction(lessonId, next);

      if (result.status === "error") {
        setDone(!next);
        setError(result.message);
      }
    });
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        onClick={toggle}
        disabled={pending}
        variant={done ? "success" : "primary"}
        size="lg"
        className="w-full sm:w-auto"
      >
        {pending ? (
          <GearSpinner className="h-4 w-4 text-current" />
        ) : done ? (
          <CircleCheck className="h-4 w-4" />
        ) : null}
        {done ? "Concluído" : "Marcar como concluído"}
        {!done && xpReward > 0 && (
          <span className="ml-1 font-mono text-xs opacity-80">+{xpReward} XP</span>
        )}
      </Button>

      {done && (
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          className="inline-flex items-center gap-1.5 text-xs text-ink-dim transition-colors hover:text-ink-muted"
        >
          <Undo2 className="h-3.5 w-3.5" />
          Desmarcar
        </button>
      )}

      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
