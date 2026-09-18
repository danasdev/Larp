import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { hasPermission } from "@/lib/domain/roles";
import { isInlineSafe } from "@/lib/upload";
import { readStoredFile } from "@/server/services/file.service";

/**
 * Entrega um arquivo enviado pelos usuários.
 *
 * Cuidados aplicados aqui:
 *  - exige sessão válida — nada de arquivo acessível por link solto;
 *  - anexos de entrega só são liberados a quem tem relação com a entrega;
 *  - o `Content-Type` é o validado na gravação, nunca o declarado no upload;
 *  - `nosniff` + download forçado fora de imagem/PDF, para o navegador jamais
 *    interpretar um arquivo enviado como página no nosso domínio.
 */

/** Nome de arquivo seguro para o cabeçalho, com fallback ASCII. */
function contentDisposition(name: string, inline: boolean): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(name);

  return `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

async function canRead(fileId: string, scope: string, userId: string, role: string) {
  // Foto de perfil e material de estudo circulam entre quem está no bootcamp.
  if (scope !== "SUBMISSION") return true;

  // Quem corrige vê qualquer entrega.
  if (hasPermission(role, "challenges.review")) return true;

  const attachment = await db.submissionAttachment.findFirst({
    where: { fileId },
    select: { submission: { select: { userId: true, teamId: true } } },
  });

  if (!attachment) return false;

  const { userId: authorId, teamId } = attachment.submission;

  if (authorId === userId) return true;

  // Entrega de equipe: os integrantes enxergam o anexo.
  if (!teamId) return false;

  const membership = await db.teamMember.findUnique({
    where: { userId },
    select: { teamId: true },
  });

  return membership?.teamId === teamId;
}

export async function GET(_request: Request, { params }: RouteContext<"/api/arquivos/[id]">) {
  const user = await getCurrentUser();

  if (!user) {
    return new NextResponse("Não autenticado.", { status: 401 });
  }

  const { id } = await params;
  const file = await readStoredFile(id);

  if (!file) {
    return new NextResponse("Arquivo não encontrado.", { status: 404 });
  }

  if (!(await canRead(file.id, file.scope, user.id, user.role))) {
    return new NextResponse("Sem permissão para acessar este arquivo.", { status: 403 });
  }

  // Variante com storage externo: o binário não está no banco.
  if (file.externalUrl) {
    return NextResponse.redirect(file.externalUrl);
  }

  if (!file.data) {
    return new NextResponse("Arquivo indisponível.", { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      "Content-Disposition": contentDisposition(file.name, isInlineSafe(file.mimeType)),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
