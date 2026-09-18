import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/feedback";

import { ResetPasswordForm } from "./reset-form";

export const metadata: Metadata = { title: "Redefinir senha" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/redefinir-senha">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const user = typeof params.user === "string" ? params.user : "";

  return (
    <div className="animate-rise">
      <div className="mb-7">
        <p className="label-tech mb-2">Recuperação</p>
        <h1 className="font-display text-2xl font-semibold">Definir nova senha</h1>
      </div>

      {token && user ? (
        <ResetPasswordForm token={token} userId={user} />
      ) : (
        <Alert tone="danger" title="Link inválido">
          Este link de redefinição está incompleto ou expirou.{" "}
          <Link href="/recuperar-senha" className="underline underline-offset-2">
            Solicitar um novo
          </Link>
          .
        </Alert>
      )}

      <p className="mt-6 text-center text-sm text-ink-muted">
        <Link href="/login" className="font-medium text-gold-400 hover:text-gold-300">
          Voltar para o login
        </Link>
      </p>
    </div>
  );
}
