import { ArrowRight, Cpu, Users, Wrench } from "lucide-react";

import { Logo, LogoMark } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/domain/roles";

const JOURNEY = [
  "Inscrição",
  "Acolhimento",
  "Aprendizado",
  "Desafios",
  "Equipe",
  "Evolução",
  "Avaliação",
  "LARP",
];

const PILLARS = [
  {
    icon: Cpu,
    title: "Aprender",
    text: "Trilha guiada do pensamento computacional à robótica, com materiais, questões e revisão.",
  },
  {
    icon: Wrench,
    title: "Construir",
    text: "Desafios práticos com sensores, atuadores e microcontroladores — entrega, feedback e correção.",
  },
  {
    icon: Users,
    title: "Evoluir",
    text: "Equipes, acompanhamento de progresso e avaliação que valoriza persistência, não só acerto.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const destination = user ? (canAccessAdmin(user.role) ? "/admin" : "/dashboard") : null;

  return (
    <div className="grid-blueprint relative min-h-dvh overflow-hidden bg-void">
      {/* halo dourado atrás da dobra */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[32rem] w-[52rem] -translate-x-1/2 rounded-full bg-gold-500/8 blur-[120px]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {destination ? (
            <LinkButton href={destination} size="sm">
              Ir para a plataforma
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm">
                Entrar
              </LinkButton>
              <LinkButton href="/cadastro" size="sm">
                Criar conta
              </LinkButton>
            </>
          )}
        </nav>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-20">
        <section className="pt-10 pb-16 sm:pt-16 md:pt-24">
          <div className="grid items-center gap-12 md:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="label-tech mb-4 flex items-center gap-2">
                <span className="h-px w-8 bg-gold-600" />
                Liga Acadêmica de Robótica e Programação · UNDB
              </p>

              <h1 className="font-display text-4xl leading-[1.08] font-bold text-balance sm:text-5xl lg:text-6xl">
                A jornada para entrar na{" "}
                <span className="text-gradient-gold">LARP</span> começa aqui.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                Uma plataforma feita para o bootcamp de imersão: trilha de aprendizado,
                desafios práticos, equipes e acompanhamento real da sua evolução.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <LinkButton href={destination ?? "/cadastro"} size="lg">
                  {destination ? "Continuar minha jornada" : "Começar minha inscrição"}
                  <ArrowRight className="h-4 w-4" />
                </LinkButton>
                {!destination && (
                  <LinkButton href="/login" variant="outline" size="lg">
                    Já tenho conta
                  </LinkButton>
                )}
              </div>

              <p className="mt-6 max-w-lg text-sm text-ink-dim">
                O objetivo não é descobrir quem já sabe. É descobrir quem tem interesse,
                capacidade de aprender e vontade de construir.
              </p>
            </div>

            <div className="relative mx-auto hidden w-full max-w-sm md:block">
              <div className="notched relative border border-gold-500/25 bg-surface/80 p-10 backdrop-blur">
                <LogoMark className="mx-auto h-40 w-40 animate-gear [animation-duration:38s]" />
                <div className="mt-8 space-y-3">
                  {["Trilha de 8 módulos", "Desafios com sensores e atuadores", "Equipes por PIN"].map(
                    (item) => (
                      <div key={item} className="flex items-center gap-2.5 text-sm text-ink-muted">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
                        {item}
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-line py-14">
          <p className="label-tech mb-6">A jornada</p>
          <ol className="flex flex-wrap items-center gap-x-3 gap-y-3">
            {JOURNEY.map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-muted">
                  <span className="font-mono text-[0.625rem] text-gold-600">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {step}
                </span>
                {index < JOURNEY.length - 1 && (
                  <span aria-hidden className="h-px w-4 bg-line" />
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-4 border-t border-line py-14 sm:grid-cols-3">
          {PILLARS.map(({ icon: PillarIcon, title, text }) => (
            <div
              key={title}
              className="rounded-xl border border-line bg-surface p-6 transition-colors hover:border-gold-500/30"
            >
              <PillarIcon className="h-5 w-5 text-gold-500" aria-hidden />
              <h2 className="mt-4 font-display text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="relative z-10 border-t border-line py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-ink-dim sm:flex-row">
          <p>LARP — Liga Acadêmica de Robótica e Programação · UNDB</p>
          <p className="font-mono">Plataforma de formação</p>
        </div>
      </footer>
    </div>
  );
}
