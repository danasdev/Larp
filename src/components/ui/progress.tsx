import { clamp, cn } from "@/lib/utils";

type ProgressBarProps = {
  value: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: "gold" | "success" | "info";
  /** Marcações verticais, dando aparência de instrumento de medição. */
  segmented?: boolean;
  label?: string;
};

const TONE_FILL = {
  gold: "bg-gradient-to-r from-gold-600 via-gold-500 to-gold-300",
  success: "bg-gradient-to-r from-success/70 to-success",
  info: "bg-gradient-to-r from-info/70 to-info",
};

const HEIGHTS = { sm: "h-1.5", md: "h-2.5", lg: "h-3.5" };

export function ProgressBar({
  value,
  className,
  size = "md",
  tone = "gold",
  segmented = false,
  label,
}: ProgressBarProps) {
  const safe = clamp(Math.round(value), 0, 100);

  return (
    <div
      className={cn("relative w-full overflow-hidden rounded-full bg-overlay", HEIGHTS[size], className)}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `Progresso: ${safe}%`}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", TONE_FILL[tone])}
        style={{ width: `${safe}%` }}
      />
      {segmented && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), rgba(10,10,12,0.85) calc(10% - 1px) 10%)",
          }}
        />
      )}
    </div>
  );
}

/** Indicador circular de progresso — usado no card de nível. */
export function ProgressRing({
  value,
  size = 84,
  strokeWidth = 6,
  children,
  className,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  children?: React.ReactNode;
  className?: string;
}) {
  const safe = clamp(value, 0, 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safe / 100) * circumference;

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          className="stroke-overlay"
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-gold-500 transition-[stroke-dashoffset] duration-700 ease-out"
          fill="none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/** Trilho de etapas da jornada (inscrição → avaliação). */
export function StepTrail({
  steps,
  currentIndex,
  className,
}: {
  steps: string[];
  currentIndex: number;
  className?: string;
}) {
  return (
    <ol className={cn("flex flex-wrap items-center gap-x-2 gap-y-2", className)}>
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;

        return (
          <li key={step} className="flex items-center gap-2">
            <span
              className={cn(
                "label-tech rounded-full border px-2.5 py-1 transition-colors",
                done && "border-success/30 bg-success/10 text-success",
                active && "border-gold-500/40 bg-gold-500/10 text-gold-300",
                !done && !active && "border-line bg-overlay text-ink-dim",
              )}
            >
              {step}
            </span>
            {index < steps.length - 1 && (
              <span aria-hidden className="h-px w-3 bg-line sm:w-5" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
