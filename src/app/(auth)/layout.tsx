import Link from "next/link";

import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid-blueprint relative flex min-h-dvh flex-col bg-void">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[40rem] -translate-x-1/2 rounded-full bg-gold-500/7 blur-[110px]"
      />

      <header className="relative z-10 mx-auto w-full max-w-6xl px-5 py-5">
        <Link href="/" className="inline-block">
          <Logo />
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="relative z-10 px-5 py-6 text-center text-xs text-ink-dim">
        Liga Acadêmica de Robótica e Programação · UNDB
      </footer>
    </div>
  );
}
