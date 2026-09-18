import "server-only";

import { db } from "@/lib/db";
import { UPLOAD_RULES, formatBytes, type UploadScope } from "@/lib/upload";

import type { ActionResult } from "./types";
import { actionError, actionOk } from "./types";

/**
 * Armazenamento de arquivos.
 *
 * O binário fica no banco (`StoredFile.data`), o que faz o upload funcionar
 * sem serviço externo e sem depender do disco — inclusive em hospedagem
 * serverless. Para migrar a um object storage, este arquivo é o único ponto
 * a mudar: em `storeUpload`, envie o buffer ao provedor e grave a chave em
 * `externalUrl` em vez de `data`; em `readStoredFile`, redirecione para lá.
 */

export type StoredFileRef = {
  id: string;
  url: string;
  name: string;
  size: number;
  mimeType: string;
};

/**
 * Assinaturas binárias dos formatos aceitos.
 *
 * Conferir os primeiros bytes impede que alguém renomeie um arquivo ou forje
 * o `Content-Type` para enviar outra coisa — o cabeçalho do navegador não é
 * confiável.
 */
const SIGNATURES: { mime: string; offset: number; bytes: number[] }[] = [
  { mime: "image/jpeg", offset: 0, bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/png", offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: "image/gif", offset: 0, bytes: [0x47, 0x49, 0x46, 0x38] },
  { mime: "image/webp", offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] }, // "WEBP"
  { mime: "application/pdf", offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }, // "%PDF"
  { mime: "video/mp4", offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] }, // "ftyp"
  { mime: "video/webm", offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  // ZIP cobre também .docx, .xlsx e .pptx, que são pacotes zip.
  { mime: "application/zip", offset: 0, bytes: [0x50, 0x4b, 0x03, 0x04] },
];

const ZIP_BASED = new Set([
  "application/zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

/** Formatos sem assinatura própria — validados apenas por tipo e tamanho. */
const SIGNATURELESS = new Set(["text/plain", "text/csv"]);

function matches(buffer: Uint8Array, signature: (typeof SIGNATURES)[number]): boolean {
  return signature.bytes.every((byte, index) => buffer[signature.offset + index] === byte);
}

/** Descobre o tipo real a partir do conteúdo, ignorando o que foi declarado. */
function sniffMimeType(buffer: Uint8Array): string | null {
  return SIGNATURES.find((signature) => matches(buffer, signature))?.mime ?? null;
}

type StoreInput = {
  file: File;
  scope: UploadScope;
  uploadedById: string;
};

export async function storeUpload({
  file,
  scope,
  uploadedById,
}: StoreInput): Promise<ActionResult<StoredFileRef>> {
  const rules = UPLOAD_RULES[scope];

  if (file.size === 0) {
    return actionError("O arquivo está vazio.");
  }

  if (file.size > rules.maxBytes) {
    return actionError(
      `Arquivo muito grande (${formatBytes(file.size)}). O limite é ${formatBytes(rules.maxBytes)}.`,
    );
  }

  const declared = file.type;

  if (!rules.accept.includes(declared)) {
    return actionError(`Formato não aceito. ${rules.label}.`);
  }

  const buffer = new Uint8Array(await file.arrayBuffer());

  // Confirma o tipo pelo conteúdo. Sem isso, o `accept` acima seria apenas
  // uma sugestão que qualquer cliente consegue burlar.
  if (!SIGNATURELESS.has(declared)) {
    const actual = sniffMimeType(buffer);

    const ok =
      actual === declared || (ZIP_BASED.has(declared) && actual === "application/zip");

    if (!ok) {
      return actionError("O conteúdo do arquivo não corresponde ao formato informado.");
    }
  }

  const stored = await db.storedFile.create({
    data: {
      name: file.name.slice(0, 120),
      mimeType: declared,
      size: file.size,
      scope,
      data: Buffer.from(buffer),
      uploadedById,
    },
    select: { id: true, name: true, size: true, mimeType: true },
  });

  return actionOk({ ...stored, url: `/api/arquivos/${stored.id}` });
}

export async function readStoredFile(id: string) {
  return db.storedFile.findUnique({ where: { id } });
}

/** Remove o arquivo. Usado ao trocar a foto de perfil ou apagar um material. */
export async function deleteStoredFile(id: string | null | undefined): Promise<void> {
  if (!id) return;

  try {
    await db.storedFile.delete({ where: { id } });
  } catch {
    // Já removido ou ainda referenciado — não é motivo para derrubar a ação.
  }
}

/**
 * Lê um arquivo opcional do formulário.
 * Inputs vazios chegam como `File` de tamanho zero e devem ser ignorados.
 */
export function readOptionalFile(formData: FormData, field: string): File | null {
  const value = formData.get(field);

  if (!(value instanceof File) || value.size === 0) return null;

  return value;
}

/** Todos os arquivos de um campo repetido (lista de anexos). */
export function readFileList(formData: FormData, field: string): File[] {
  return formData
    .getAll(field)
    .filter((value): value is File => value instanceof File && value.size > 0);
}
