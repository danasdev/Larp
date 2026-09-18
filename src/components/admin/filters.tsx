"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Input, Select } from "@/components/ui/form";

export type FilterOption = { value: string; label: string };

export type FilterConfig = {
  name: string;
  label: string;
  options: FilterOption[];
};

/**
 * Barra de busca e filtros que reflete o estado na URL.
 * Manter na URL permite compartilhar recortes e voltar sem perder o filtro.
 */
export function FilterBar({
  filters = [],
  searchPlaceholder = "Buscar…",
}: {
  filters?: FilterConfig[];
  searchPlaceholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  const apply = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  };

  // Busca com atraso, para não navegar a cada tecla.
  useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (search === current) return;

    const timer = setTimeout(() => apply({ q: search }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const hasFilters =
    Boolean(searchParams.get("q")) || filters.some((filter) => searchParams.get(filter.name));

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-dim" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={searchPlaceholder}
          className="pl-9"
          aria-label="Buscar"
        />
      </div>

      {filters.map((filter) => (
        <Select
          key={filter.name}
          value={searchParams.get(filter.name) ?? ""}
          onChange={(event) => apply({ [filter.name]: event.target.value })}
          className="w-auto min-w-36"
          aria-label={filter.label}
        >
          <option value="">{filter.label}</option>
          {filter.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ))}

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setSearch("");
            startTransition(() => router.replace(pathname));
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs text-ink-muted transition-colors hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
          Limpar
        </button>
      )}

      {isPending && <span className="label-tech">atualizando…</span>}
    </div>
  );
}
