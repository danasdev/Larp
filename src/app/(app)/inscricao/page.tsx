import type { Metadata } from "next";

import { ApplicationForm } from "@/components/application/application-form";
import { SectionHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { StepTrail } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { getApplication } from "@/server/services/application.service";

export const metadata: Metadata = { title: "Inscrição" };

export default async function ApplicationPage() {
  const user = await requireUser("/inscricao");
  const application = await getApplication(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <SectionHeader
        label="Processo seletivo"
        title="Minha inscrição"
        description="Estas respostas formam seu perfil e orientam a organização na montagem das turmas e equipes."
      />

      <StepTrail
        steps={["Conta criada", "Inscrição", "Bootcamp", "Avaliação"]}
        currentIndex={application?.status === "SUBMITTED" ? 2 : 1}
      />

      {!application && (
        <Alert tone="warning" title="Você ainda não preencheu a inscrição">
          Leva uns 10 minutos. Dá para salvar como rascunho e terminar depois.
        </Alert>
      )}

      <ApplicationForm values={application} />
    </div>
  );
}
