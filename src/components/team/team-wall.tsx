"use client";

import { Pin, Send } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { Avatar } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";
import { Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatRelative } from "@/lib/utils";
import { createTeamPostAction } from "@/server/actions/participant.actions";
import { IDLE } from "@/lib/form-state";

export type WallPost = {
  id: string;
  body: string;
  pinned: boolean;
  createdAt: Date;
  author: { fullName: string; avatarUrl: string | null };
};

/** Mural simples da equipe — comunicação sem a complexidade de um chat. */
export function TeamWall({ posts }: { posts: WallPost[] }) {
  const [state, formAction] = useActionState(createTeamPostAction, IDLE);
  const formRef = useRef<HTMLFormElement>(null);

  // Limpa o campo após publicar com sucesso.
  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <div className="space-y-4">
      <form ref={formRef} action={formAction} className="space-y-2">
        <Textarea
          name="body"
          rows={3}
          placeholder="Escreva um recado para a equipe…"
          required
          maxLength={2000}
        />
        <div className="flex items-center justify-between gap-2">
          {state.status === "error" ? (
            <p className="text-xs text-danger" role="alert">
              {state.message}
            </p>
          ) : (
            <span />
          )}
          <SubmitButton size="sm" pendingLabel="Publicando…">
            <Send className="h-3.5 w-3.5" />
            Publicar
          </SubmitButton>
        </div>
      </form>

      {posts.length === 0 ? (
        <EmptyState
          title="O mural está vazio"
          description="Combine horários, divida tarefas e registre decisões da equipe aqui."
        />
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <li
              key={post.id}
              className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
            >
              <div className="flex items-center gap-2.5">
                <Avatar name={post.author.fullName} src={post.author.avatarUrl} size="xs" />
                <span className="text-sm font-medium text-ink">{post.author.fullName}</span>
                <span className="text-xs text-ink-dim">{formatRelative(post.createdAt)}</span>
                {post.pinned && (
                  <Pin className="ml-auto h-3.5 w-3.5 text-gold-500" aria-label="Fixado" />
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-muted">
                {post.body}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
