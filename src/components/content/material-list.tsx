import { ExternalLink, FileText, Film, Image as ImageIcon, Link2, Paperclip } from "lucide-react";

import { Markdown } from "@/components/ui/markdown";
import { MATERIAL_TYPE_LABELS, type MaterialType } from "@/lib/domain/enums";
import { cn } from "@/lib/utils";

export type MaterialItem = {
  id: string;
  type: string;
  title: string;
  description: string | null;
  url: string | null;
  content: string | null;
  language: string | null;
};

const TYPE_ICONS: Partial<Record<MaterialType, typeof Link2>> = {
  LINK: Link2,
  PDF: FileText,
  DOC: FileText,
  FILE: Paperclip,
  VIDEO: Film,
  IMAGE: ImageIcon,
};

/** Converte URLs do YouTube para o formato embutível. */
function youtubeEmbed(url: string): string | null {
  const match =
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url) ?? null;

  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function MaterialShell({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string | null;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-line bg-surface p-4", className)}>
      <p className="font-medium text-ink">{title}</p>
      {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function MaterialList({ materials }: { materials: MaterialItem[] }) {
  if (materials.length === 0) return null;

  return (
    <div className="space-y-3">
      {materials.map((material) => {
        const type = material.type as MaterialType;

        if (type === "TEXT" && material.content) {
          return (
            <MaterialShell key={material.id} title={material.title} description={material.description}>
              <Markdown content={material.content} />
            </MaterialShell>
          );
        }

        if (type === "CODE" && material.content) {
          return (
            <MaterialShell key={material.id} title={material.title} description={material.description}>
              <pre className="overflow-x-auto rounded-lg border border-line bg-void p-4">
                <code className="font-mono text-xs leading-relaxed text-ink">
                  {material.content}
                </code>
              </pre>
              {material.language && (
                <p className="label-tech mt-2">{material.language}</p>
              )}
            </MaterialShell>
          );
        }

        if (type === "IMAGE" && material.url) {
          return (
            <MaterialShell key={material.id} title={material.title} description={material.description}>
              {/* Imagens vêm de URLs cadastradas pelo administrador. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={material.url}
                alt={material.title}
                className="w-full rounded-lg border border-line"
                loading="lazy"
              />
            </MaterialShell>
          );
        }

        if (type === "VIDEO" && material.url) {
          const embed = youtubeEmbed(material.url);
          // Vídeo enviado pelo painel é servido por nós e toca direto.
          const isUploaded = material.url.startsWith("/api/arquivos/");

          return (
            <MaterialShell key={material.id} title={material.title} description={material.description}>
              {embed ? (
                <div className="aspect-video overflow-hidden rounded-lg border border-line">
                  <iframe
                    src={embed}
                    title={material.title}
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              ) : isUploaded ? (
                <video
                  src={material.url}
                  controls
                  preload="metadata"
                  className="w-full rounded-lg border border-line"
                />
              ) : (
                <ExternalMaterial url={material.url} label="Abrir vídeo" />
              )}
            </MaterialShell>
          );
        }

        const Glyph = TYPE_ICONS[type] ?? Paperclip;

        return (
          <a
            key={material.id}
            href={material.url ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-gold-500/35 hover:bg-raised"
          >
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-overlay text-gold-500">
              <Glyph className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink">{material.title}</span>
              {material.description && (
                <span className="mt-0.5 block text-sm text-ink-muted">{material.description}</span>
              )}
              <span className="label-tech mt-1.5 block">{MATERIAL_TYPE_LABELS[type] ?? type}</span>
            </span>
            <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-ink-dim" />
          </a>
        );
      })}
    </div>
  );
}

function ExternalMaterial({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm text-gold-400 hover:text-gold-300"
    >
      {label}
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
