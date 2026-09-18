"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Seletor de nota de um critério (escala 1..max).
 *
 * Emite dois campos ocultos por critério — `criterionIds` e `criterionScores` —
 * sempre na mesma ordem, para que o servidor consiga reagrupá-los em pares.
 *
 * Radios nativos não servem aqui: dentro de um mesmo formulário eles se
 * agrupam por `name`, o que faria a escolha de um critério desmarcar a dos
 * outros. O estado local resolve isso mantendo a UI de botões.
 */
export function ScorePicker({
  criterionId,
  label,
  description,
  max = 5,
  defaultValue = 0,
  scaleLabels,
}: {
  criterionId: string;
  label: string;
  description?: string | null;
  max?: number;
  defaultValue?: number;
  /** Rótulo por nota, ex.: 1 → "Muito abaixo". */
  scaleLabels?: Record<number, string>;
}) {
  const [score, setScore] = useState(defaultValue);

  return (
    <div>
      <input type="hidden" name="criterionIds" value={criterionId} />
      <input type="hidden" name="criterionScores" value={score} />

      <p className="text-sm font-medium text-ink">{label}</p>
      {description && <p className="mt-0.5 text-xs text-ink-dim">{description}</p>}

      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {Array.from({ length: max }, (_, index) => index + 1).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setScore(score === value ? 0 : value)}
            aria-pressed={score === value}
            title={scaleLabels?.[value]}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
              score === value
                ? "border-gold-500/60 bg-gold-500/10 text-gold-300"
                : "border-line bg-void text-ink-muted hover:border-line-strong hover:text-ink",
            )}
          >
            {scaleLabels?.[value] ? `${value} — ${scaleLabels[value]}` : value}
          </button>
        ))}
      </div>
    </div>
  );
}
