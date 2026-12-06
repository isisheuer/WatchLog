import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { ArrowRight, Loader2, Plus, Search as SearchIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PosterCard, PosterGrid } from "@/components/PosterCard";
import { PosterSkeleton } from "@/components/Skeletons";
import { QuickAddDialog } from "@/components/QuickAddDialog";
import { useDebounced } from "@/components/TitlePicker";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import type { MediaType } from "@/lib/format";

const RECENT_KEY = "watchlog-recent-searches";

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

export default function Search() {
  const params = useSearch();
  const initial = new URLSearchParams(params).get("q") ?? "";
  const [term, setTerm] = useState(initial);
  const [type, setType] = useState<"multi" | "movie" | "tv">("multi");
  const [page, setPage] = useState(1);
  const [recent, setRecent] = useState<string[]>([]);
  const [quickAdd, setQuickAdd] = useState<{
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    year: number | null;
  } | null>(null);

  const debounced = useDebounced(term.trim(), 400);
  const status = trpc.catalog.status.useQuery();

  type Hit = {
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    posterPath: string | null;
    year: number | null;
  };
  const [pages, setPages] = useState<Hit[]>([]);

  useEffect(() => setRecent(readRecent()), []);
  useEffect(() => {
    setPage(1);
    setPages([]);
  }, [debounced, type]);

  const results = trpc.catalog.search.useQuery(
    { query: debounced, type, page },
    { enabled: debounced.length >= 2 }
  );

  useEffect(() => {
    if (!results.data) return;
    if (results.data.page <= 1) setPages(results.data.hits);
    else setPages(previous => [...previous, ...results.data.hits]);
  }, [results.data]);

  useEffect(() => {
    if (!results.data || results.data.page !== 1) return;
    const query = debounced;
    if (!query) return;
    const next = [query, ...readRecent().filter(item => item !== query)].slice(0, 8);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignora
    }
    setRecent(next);
  }, [results.data, debounced]);

  const configured = status.data?.configured ?? true;

  return (
    <div className="container space-y-6 pt-6">
      <PageHeader
        eyebrow="Catálogo"
        title="Encontrar um título"
        description="Busque em português ou no idioma original. Os dados — capa, sinopse, elenco, temporadas — são importados do TMDB."
      />

      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-2xl border border-border bg-card/60 px-4 py-3 focus-within:border-amber/50">
          <SearchIcon size={18} className="text-muted-foreground" />
          <input
            autoFocus
            value={term}
            onChange={event => setTerm(event.target.value)}
            placeholder="O nome do filme ou da série…"
            aria-label="Buscar título"
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/80"
          />
          {term && (
            <button
              type="button"
              onClick={() => setTerm("")}
              aria-label="Limpar busca"
              className="rounded-full p-1 text-muted-foreground hover:text-foreground">
              <X size={16} />
            </button>
          )}
          {results.isFetching && <Loader2 size={16} className="animate-spin text-amber" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { value: "multi", label: "Tudo" },
              { value: "movie", label: "Filmes" },
              { value: "tv", label: "Séries" },
            ] as const
          ).map(option => (
            <button
              key={option.value}
              type="button"
              onClick={() => setType(option.value)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                type === option.value
                  ? "border-amber bg-amber text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}>
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!configured && (
        <div className="rounded-xl border border-amber/30 bg-amber/10 px-4 py-3 text-sm leading-relaxed">
          <strong className="font-semibold">O catálogo ainda não está conectado.</strong> Adicione a
          chave da API do TMDB nas configurações do projeto para pesquisar e importar novos títulos.
        </div>
      )}

      {term.trim().length < 2 && (
        <div className="space-y-6">
          {recent.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Buscas recentes
              </h2>
              <div className="flex flex-wrap gap-2">
                {recent.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTerm(item)}
                    className="rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs transition hover:border-amber/40">
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          <EmptyState
            icon={SearchIcon}
            title="Comece pelo nome"
            description="Digite ao menos duas letras. Você pode buscar em português — “Cidade de Deus”, “Succession”, “A Viagem de Chihiro”."
            action={
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/library">
                  Ou navegue pela sua biblioteca <ArrowRight size={14} />
                </Link>
              </Button>
            }
          />
        </div>
      )}

      {results.error && (
        <div className="rounded-xl border border-rosewood/30 bg-rosewood/10 px-4 py-3 text-sm text-rosewood">
          {results.error.message}
        </div>
      )}

      {results.isLoading && debounced.length >= 2 && (
        <PosterGrid>
          <PosterSkeleton count={8} />
        </PosterGrid>
      )}

      {!results.isLoading && debounced.length >= 2 && pages.length === 0 && !results.error && (
        <EmptyState
          icon={SearchIcon}
          title="Nada por aqui"
          description={`Não encontramos resultados para “${debounced}”. Tente o título original ou outro idioma.`}
        />
      )}

      {pages.length > 0 && (
        <>
          <PosterGrid>
            {pages.map(hit => (
              <PosterCard
                key={`${hit.mediaType}-${hit.tmdbId}`}
                title={{
                  tmdbId: hit.tmdbId,
                  mediaType: hit.mediaType,
                  title: hit.title,
                  posterPath: hit.posterPath,
                  year: hit.year,
                }}
                overlay={
                  <button
                    type="button"
                    aria-label={`Adicionar ${hit.title} à biblioteca`}
                    onClick={event => {
                      event.preventDefault();
                      event.stopPropagation();
                      setQuickAdd({
                        tmdbId: hit.tmdbId,
                        mediaType: hit.mediaType,
                        title: hit.title,
                        year: hit.year,
                      });
                    }}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-amber hover:text-black">
                    <Plus size={16} strokeWidth={2.4} />
                  </button>
                }
              />
            ))}
          </PosterGrid>

          {results.data && results.data.page < results.data.totalPages && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={results.isFetching}
                onClick={() => setPage(current => current + 1)}>
                {results.isFetching && <Loader2 size={14} className="animate-spin" />}
                Carregar mais resultados
              </Button>
            </div>
          )}
        </>
      )}

      <QuickAddDialog hit={quickAdd} onClose={() => setQuickAdd(null)} />
    </div>
  );
}
