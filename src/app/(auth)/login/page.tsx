import type { Metadata } from "next";
import Link from "next/link";

import { redirectIfAuthenticated } from "@/lib/auth/redirect-if-authenticated";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await redirectIfAuthenticated();

  const { next } = await searchParams;

  return (
    <div className="animate-rise">
      <div className="mb-7">
        <p className="label-tech mb-2">Acesso</p>
        <h1 className="font-display text-2xl font-semibold">Entrar na plataforma</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Use o e-mail ou o nome de usuário cadastrado.
        </p>
      </div>

      <LoginForm next={typeof next === "string" ? next : undefined} />

      <p className="mt-6 text-center text-sm text-ink-muted">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-gold-400 hover:text-gold-300">
          Criar conta
        </Link>
      </p>
    </div>
  );
}
