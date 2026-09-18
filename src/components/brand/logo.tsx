import { cn } from "@/lib/utils";

/**
 * Marca da LARP: engrenagem dentada envolvendo um braço robótico.
 * Desenhada em SVG para escalar bem em qualquer tamanho e herdar a cor
 * do contexto (`currentColor` no dourado da marca).
 */

const TEETH = 16;

function GearTeeth() {
  return (
    <g>
      {Array.from({ length: TEETH }, (_, index) => (
        <rect
          key={index}
          x="46.4"
          y="1.5"
          width="7.2"
          height="11"
          rx="1.6"
          transform={`rotate(${(360 / TEETH) * index} 50 50)`}
        />
      ))}
    </g>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="LARP"
      className={cn("text-gold-500", className)}
      fill="currentColor"
    >
      <GearTeeth />
      {/* anel da engrenagem */}
      <path
        d="M50 9.5A40.5 40.5 0 1 1 9.5 50 40.55 40.55 0 0 1 50 9.5Zm0 8A32.5 32.5 0 1 0 82.5 50 32.54 32.54 0 0 0 50 17.5Z"
        fillRule="evenodd"
      />
      {/* braço robótico: base, elo inferior, cotovelo, elo superior e garra */}
      <g>
        <circle cx="36" cy="74" r="7.5" />
        <rect x="31.5" y="44" width="9" height="28" rx="4.5" transform="rotate(-14 36 58)" />
        <circle cx="43" cy="45" r="6" />
        <rect x="41" y="24" width="8.5" height="24" rx="4.25" transform="rotate(24 45 36)" />
        <circle cx="55" cy="27" r="5.5" />
        <path d="M60.5 22.5h13a2.5 2.5 0 0 1 0 5h-7v6.5a2.5 2.5 0 0 1-5 0Z" />
      </g>
    </svg>
  );
}

type LogoProps = {
  className?: string;
  markClassName?: string;
  /** Oculta o texto — útil em barras compactas e no mobile. */
  hideWordmark?: boolean;
};

export function Logo({ className, markClassName, hideWordmark = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={cn("h-8 w-8 shrink-0", markClassName)} />
      {!hideWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-ink">LARP</span>
          <span className="label-tech mt-0.5 text-[0.5625rem] tracking-[0.18em]">UNDB</span>
        </span>
      )}
    </span>
  );
}

/** Engrenagem girando — usada nos estados de carregamento. */
export function GearSpinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn("h-6 w-6 animate-gear text-gold-500", className)}
      fill="currentColor"
    >
      <GearTeeth />
      <path
        d="M50 9.5A40.5 40.5 0 1 1 9.5 50 40.55 40.55 0 0 1 50 9.5Zm0 8A32.5 32.5 0 1 0 82.5 50 32.54 32.54 0 0 0 50 17.5Z"
        fillRule="evenodd"
      />
    </svg>
  );
}
