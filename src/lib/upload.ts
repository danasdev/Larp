/**
 * Regras de upload compartilhadas entre servidor e cliente.
 *
 * O cliente usa para montar o `accept` do input e avisar sobre o tamanho antes
 * de enviar; o servidor revalida tudo (ver `file.service.ts`). O que vale é
 * sempre a checagem do servidor — a daqui é só conveniência.
 */

export const UPLOAD_SCOPES = ["AVATAR", "MATERIAL", "SUBMISSION"] as const;
export type UploadScope = (typeof UPLOAD_SCOPES)[number];

const MB = 1024 * 1024;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

const DOCUMENT_TYPES = [
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;

export const UPLOAD_RULES: Record<
  UploadScope,
  { maxBytes: number; accept: readonly string[]; label: string }
> = {
  AVATAR: {
    maxBytes: 2 * MB,
    accept: IMAGE_TYPES,
    label: "Imagem de até 2 MB (JPG, PNG, WEBP ou GIF)",
  },
  MATERIAL: {
    maxBytes: 10 * MB,
    accept: [...IMAGE_TYPES, ...DOCUMENT_TYPES, ...VIDEO_TYPES],
    label: "Até 10 MB — imagem, PDF, documento, planilha ou vídeo curto",
  },
  SUBMISSION: {
    maxBytes: 10 * MB,
    accept: [...IMAGE_TYPES, ...DOCUMENT_TYPES, ...VIDEO_TYPES],
    label: "Até 10 MB — foto do circuito, PDF, código compactado ou vídeo curto",
  },
};

/** Valor pronto para o atributo `accept` de `<input type="file">`. */
export function acceptAttribute(scope: UploadScope): string {
  return UPLOAD_RULES[scope].accept.join(",");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

/**
 * Tipos que podem ser exibidos direto no navegador. Todo o resto é entregue
 * como download, para nunca ser interpretado como página no nosso domínio.
 */
export function isInlineSafe(mimeType: string): boolean {
  return (IMAGE_TYPES as readonly string[]).includes(mimeType) || mimeType === "application/pdf";
}
