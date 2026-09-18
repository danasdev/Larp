"use client";

import { Paperclip, Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Alert, FormFeedback } from "@/components/ui/feedback";
import { FileInput } from "@/components/ui/file-input";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { ATTACHMENT_TYPE_LABELS, ATTACHMENT_TYPES } from "@/lib/domain/enums";
import { saveSubmissionAction } from "@/server/actions/participant.actions";
import { IDLE } from "@/lib/form-state";

export type ExistingAttachment = {
  id: string;
  type: string;
  title: string | null;
  url: string | null;
  fileId: string | null;
  content: string | null;
};

type AttachmentRow = { key: string; type: string; title: string; value: string };

/** Anexos por link ou texto viram linhas editáveis; arquivos têm lista própria. */
function toRows(attachments: ExistingAttachment[]): AttachmentRow[] {
  return attachments
    .filter((attachment) => !attachment.fileId)
    .map((attachment) => ({
      key: attachment.id,
      type: attachment.type,
      title: attachment.title ?? "",
      value: attachment.url ?? attachment.content ?? "",
    }));
}

/**
 * Formulário de entrega.
 *
 * Anexos são listas paralelas (`attachmentTypes[]`, `attachmentTitles[]`,
 * `attachmentValues[]`) reagrupadas no servidor — evita upload de arquivo
 * e mantém a entrega funcional em qualquer hospedagem.
 */
export function SubmissionForm({
  challengeId,
  description,
  attachments,
  readOnly = false,
  isTeam = false,
}: {
  challengeId: string;
  description: string;
  attachments: ExistingAttachment[];
  readOnly?: boolean;
  isTeam?: boolean;
}) {
  const [state, formAction] = useActionState(saveSubmissionAction, IDLE);
  const [rows, setRows] = useState<AttachmentRow[]>(() => toRows(attachments));
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  // Arquivos já enviados: seguem na entrega a menos que sejam removidos aqui.
  const [keptFiles, setKeptFiles] = useState(() =>
    attachments.filter((attachment) => attachment.fileId),
  );

  const addRow = () =>
    setRows((current) => [
      ...current,
      { key: `new-${Date.now()}`, type: "LINK", title: "", value: "" },
    ]);

  const removeRow = (key: string) =>
    setRows((current) => current.filter((row) => row.key !== key));

  const updateRow = (key: string, patch: Partial<AttachmentRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  if (readOnly) {
    return (
      <Alert tone="success" title="Entrega aprovada">
        Este desafio já foi concluído e não aceita novas entregas.
      </Alert>
    );
  }

  return (
    <Card>
      <CardBody>
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="challengeId" value={challengeId} />

          <FormFeedback state={state} />

          {isTeam && (
            <Alert tone="info">
              Este é um desafio de equipe: a entrega é única e qualquer integrante pode
              atualizá-la.
            </Alert>
          )}

          <Field
            label="Descrição da solução"
            htmlFor="description"
            hint="Explique como você resolveu, o que funcionou e o que travou no caminho."
            error={fieldErrors?.description}
            required
          >
            <Textarea
              id="description"
              name="description"
              rows={7}
              defaultValue={description}
              placeholder="Montei o circuito com o sensor no pino 7 e o servo no 9. O maior desafio foi…"
              required
            />
          </Field>

          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-ink">Arquivos</p>
              <p className="text-xs text-ink-dim">
                Fotos do circuito, PDF, código compactado. Vídeo longo é melhor por link.
              </p>
            </div>

            {keptFiles.length > 0 && (
              <ul className="space-y-1.5">
                {keptFiles.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center gap-2 rounded-lg border border-line bg-void px-3 py-2 text-xs"
                  >
                    <input type="hidden" name="keepFileIds" value={file.fileId ?? ""} />
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-gold-500" />
                    <a
                      href={file.url ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 flex-1 truncate text-ink hover:text-gold-400"
                    >
                      {file.title ?? "Arquivo enviado"}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setKeptFiles((current) => current.filter((item) => item.id !== file.id))
                      }
                      aria-label="Remover arquivo da entrega"
                      className="shrink-0 text-ink-dim transition-colors hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <FileInput
              name="attachmentFiles"
              scope="SUBMISSION"
              multiple
              label="Enviar arquivos do computador"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-ink">Links e código</p>
                <p className="text-xs text-ink-dim">
                  Vídeo no YouTube/Drive, repositório ou trecho de código colado.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={addRow}>
                <Plus className="h-3.5 w-3.5" />
                Adicionar
              </Button>
            </div>

            {rows.map((row) => {
              const isInline = row.type === "CODE" || row.type === "TEXT";

              return (
                <div key={row.key} className="rounded-lg border border-line bg-void p-3">
                  <div className="flex flex-wrap gap-2">
                    <Select
                      name="attachmentTypes"
                      value={row.type}
                      onChange={(event) => updateRow(row.key, { type: event.target.value })}
                      className="w-full sm:w-40"
                      aria-label="Tipo do anexo"
                    >
                      {ATTACHMENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {ATTACHMENT_TYPE_LABELS[type]}
                        </option>
                      ))}
                    </Select>

                    <Input
                      name="attachmentTitles"
                      value={row.title}
                      onChange={(event) => updateRow(row.key, { title: event.target.value })}
                      placeholder="Título (opcional)"
                      className="flex-1"
                      aria-label="Título do anexo"
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeRow(row.key)}
                      aria-label="Remover anexo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {isInline ? (
                    <Textarea
                      name="attachmentValues"
                      value={row.value}
                      onChange={(event) => updateRow(row.key, { value: event.target.value })}
                      rows={5}
                      placeholder={row.type === "CODE" ? "// cole seu código aqui" : "Texto"}
                      className="mt-2 font-mono text-xs"
                      aria-label="Conteúdo do anexo"
                    />
                  ) : (
                    <Input
                      name="attachmentValues"
                      value={row.value}
                      onChange={(event) => updateRow(row.key, { value: event.target.value })}
                      placeholder="https://…"
                      className="mt-2"
                      aria-label="Endereço do anexo"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <SubmitButton name="submit" value="on" pendingLabel="Enviando…">
              Enviar para avaliação
            </SubmitButton>

            <button
              type="submit"
              className="rounded-lg border border-line px-4 py-2 text-sm text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              Salvar rascunho
            </button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
