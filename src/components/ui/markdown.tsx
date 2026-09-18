import { Fragment, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Renderizador de Markdown reduzido para os materiais de estudo.
 *
 * Cobre o que os administradores realmente usam ao escrever conteúdo
 * (títulos, listas, código, citações, negrito, links) e produz elementos
 * React — nunca HTML bruto — de modo que conteúdo cadastrado no painel
 * não consegue injetar scripts.
 */

const INLINE_PATTERN = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(INLINE_PATTERN).filter(Boolean).map((chunk, index) => {
    const key = `${keyPrefix}-${index}`;

    if (chunk.startsWith("`") && chunk.endsWith("`")) {
      return <code key={key}>{chunk.slice(1, -1)}</code>;
    }

    if (chunk.startsWith("**") && chunk.endsWith("**")) {
      return <strong key={key}>{chunk.slice(2, -2)}</strong>;
    }

    if (chunk.startsWith("*") && chunk.endsWith("*")) {
      return <em key={key}>{chunk.slice(1, -1)}</em>;
    }

    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (link) {
      const [, label, href] = link;
      const isExternal = /^https?:\/\//.test(href);

      return (
        <a
          key={key}
          href={href}
          {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {label}
        </a>
      );
    }

    return <Fragment key={key}>{chunk}</Fragment>;
  });
}

type Block =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "code"; language: string | null; code: string }
  | { kind: "quote"; text: string };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];

  let index = 0;
  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    // bloco de código cercado por ```
    if (line.trimStart().startsWith("```")) {
      const language = line.trim().slice(3).trim() || null;
      const code: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].trimStart().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }

      index += 1;
      blocks.push({ kind: "code", language, code: code.join("\n") });
      continue;
    }

    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({
        kind: "heading",
        level: heading[1].length === 2 ? 2 : 3,
        text: heading[2],
      });
      index += 1;
      continue;
    }

    if (line.trimStart().startsWith("> ")) {
      const quote: string[] = [];
      while (index < lines.length && lines[index].trimStart().startsWith("> ")) {
        quote.push(lines[index].trimStart().slice(2));
        index += 1;
      }
      blocks.push({ kind: "quote", text: quote.join(" ") });
      continue;
    }

    const bullet = /^\s*[-*]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;

    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const pattern = ordered ? numbered : bullet;
      const items: string[] = [];

      while (index < lines.length && pattern.test(lines[index])) {
        items.push(lines[index].replace(pattern, ""));
        index += 1;
      }

      blocks.push({ kind: "list", ordered, items });
      continue;
    }

    const paragraph: string[] = [];
    while (
      index < lines.length &&
      lines[index].trim() !== "" &&
      !/^(#{2,3})\s/.test(lines[index]) &&
      !bullet.test(lines[index]) &&
      !numbered.test(lines[index]) &&
      !lines[index].trimStart().startsWith("```") &&
      !lines[index].trimStart().startsWith("> ")
    ) {
      paragraph.push(lines[index]);
      index += 1;
    }

    blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
  }

  return blocks;
}

export function Markdown({ content, className }: { content: string; className?: string }) {
  const blocks = parseBlocks(content);

  return (
    <div className={cn("prose-larp", className)}>
      {blocks.map((block, index) => {
        const key = `block-${index}`;

        switch (block.kind) {
          case "heading":
            return block.level === 2 ? (
              <h2 key={key}>{renderInline(block.text, key)}</h2>
            ) : (
              <h3 key={key}>{renderInline(block.text, key)}</h3>
            );

          case "list":
            return block.ordered ? (
              <ol key={key}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ol>
            ) : (
              <ul key={key}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ul>
            );

          case "code":
            return (
              <pre key={key}>
                <code>{block.code}</code>
              </pre>
            );

          case "quote":
            return <blockquote key={key}>{renderInline(block.text, key)}</blockquote>;

          default:
            return <p key={key}>{renderInline(block.text, key)}</p>;
        }
      })}
    </div>
  );
}
