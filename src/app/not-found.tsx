import { Logo } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid-blueprint flex min-h-dvh flex-col items-center justify-center bg-void px-5 text-center">
      <Logo className="mb-10" />

      <p className="font-mono text-5xl font-bold text-gold-600">404</p>

      <h1 className="mt-4 font-display text-2xl font-semibold">Página não encontrada</h1>

      <p className="mt-2 max-w-md text-sm text-ink-muted">
        O endereço acessado não existe ou o conteúdo foi removido.
      </p>

      <LinkButton href="/" className="mt-7">
        Voltar para o início
      </LinkButton>
    </div>
  );
}
