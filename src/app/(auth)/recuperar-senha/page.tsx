import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "./forgot-form";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <div className="animate-rise">
      <div className="mb-7">
        <p className="label-tech mb-2">Recuperação</p>
        <h1 className="font-display text-2xl font-semibold">Esqueci minha senha</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Informe o e-mail cadastrado para receber o link de redefinição.
        </p>
      </div>

      <ForgotPasswordForm />

      <p className="mt-6 text-center text-sm text-ink-muted">
        <Link href="/login" className="font-medium text-gold-400 hover:text-gold-300">
          Voltar para o login
        </Link>
      </p>
    </div>
  );
}
