import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/feedback";
import { redirectIfAuthenticated } from "@/lib/auth/redirect-if-authenticated";
import { getSettings } from "@/server/services/settings.service";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Criar conta" };

export default async function RegisterPage() {
  await redirectIfAuthenticated();

  const settings = await getSettings();

  return (
    <div className="animate-rise">
      <div className="mb-7">
        <p className="label-tech mb-2">Inscrição</p>
        <h1 className="font-display text-2xl font-semibold">Criar minha conta</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Estes dados ajudam a organização a montar as turmas e as equipes.
        </p>
      </div>

      {settings.registrationOpen ? (
        <RegisterForm />
      ) : (
        <Alert tone="warning" title="Inscrições encerradas">
          O período de inscrição não está aberto no momento. Fale com a organização da LARP
          para mais informações.
        </Alert>
      )}

      <p className="mt-6 text-center text-sm text-ink-muted">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-gold-400 hover:text-gold-300">
          Entrar
        </Link>
      </p>
    </div>
  );
}
