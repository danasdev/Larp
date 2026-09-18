"use client";

import { Paperclip, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

import { acceptAttribute, formatBytes, UPLOAD_RULES, type UploadScope } from "@/lib/upload";
import { cn } from "@/lib/utils";

/**
 * Seleção de arquivos do computador.
 *
 * A checagem de tamanho aqui é só para dar retorno imediato — quem decide é o
 * servidor, que revalida tipo, tamanho e assinatura binária.
 */
export function FileInput({
  name,
  scope,
  multiple = false,
  label = "Escolher arquivo",
  className,
}: {
  name: string;
  scope: UploadScope;
  multiple?: boolean;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const rules = UPLOAD_RULES[scope];

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(event.target.files ?? []);
    const tooBig = chosen.find((file) => file.size > rules.maxBytes);

    if (tooBig) {
      setError(
        `"${tooBig.name}" tem ${formatBytes(tooBig.size)} — o limite é ${formatBytes(rules.maxBytes)}.`,
      );
      event.target.value = "";
      setFiles([]);
      return;
    }

    setError(null);
    setFiles(chosen);
  };

  const clear = () => {
    if (inputRef.current) inputRef.current.value = "";
    setFiles([]);
    setError(null);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <label
        className={cn(
          "flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-line bg-void px-4 py-3 transition-colors",
          "hover:border-gold-500/50 hover:bg-surface",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          name={name}
          multiple={multiple}
          accept={acceptAttribute(scope)}
          onChange={handleChange}
          className="sr-only"
        />
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-overlay text-gold-500">
          <Upload className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm text-ink">{label}</span>
          <span className="block text-xs text-ink-dim">{rules.label}</span>
        </span>
      </label>

      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file) => (
            <li
              key={file.name + file.size}
              className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs"
            >
              <Paperclip className="h-3.5 w-3.5 shrink-0 text-gold-500" />
              <span className="min-w-0 flex-1 truncate text-ink">{file.name}</span>
              <span className="shrink-0 text-ink-dim">{formatBytes(file.size)}</span>
            </li>
          ))}

          <li>
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-danger"
            >
              <X className="h-3.5 w-3.5" />
              {files.length > 1 ? "Limpar seleção" : "Remover"}
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
