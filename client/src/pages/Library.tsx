import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import {
  ArrowRight,
  ArrowUpDown,
  BookMarked,
  Globe2,
  ListPlus,
  Lock,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PosterCard, PosterGrid } from "@/components/PosterCard";
import { PosterSkeleton } from "@/components/Skeletons";
import { posterUrl, ratingToStars } from "@/lib/format";
import {
  countAdvancedFilters,
  DEFAULT_FILTERS,
  describeActiveFilters,
  hasActiveFilters,
  resolveInitialFilters,
  saveFilters,
  SORTS,
  STATUS_TABS,
  TYPE_OPTIONS,
  type LibraryFilters,
  type SortKey,
  type StatusFilter,
  type TypeFilter,
} from "@/lib/libraryFilters";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

export default function Library() {
  const params = useSearch();
  const [, navigate] = useLocation();
  const [initialFilters] = useState<LibraryFilters>(() => resolveInitialFilters(params));

  const [type, setType] = useState<TypeFilter>(initialFilters.type);
  const [status, setStatus] = useState<StatusFilter>(initialFilters.status);
  const [sort, setSort] = useState<SortKey>(initialFilters.sort);
  const [q, setQ] = useState(initialFilters.q);
  const [favoritesOnly, setFavoritesOnly] = useState(initialFilters.favoritesOnly);
  const [genre, setGenre] = useState<string>(initialFilters.genre);
  const [yearFrom, setYearFrom] = useState(initialFilters.yearFrom);
  const [yearTo, setYearTo] = useState(initialFilters.yearTo);
  const [minRating, setMinRating] = useState(initialFilters.minRating);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const currentFilters = useMemo<LibraryFilters>(
    () => ({ type, status, sort, q, favoritesOnly, genre, yearFrom, yearTo, minRating }),
    [type, status, sort, q, favoritesOnly, genre, yearFrom, yearTo, minRating]
  );

  // Mantém os filtros escolhidos para quando o usuário voltar de um título.
  useEffect(() => {
    saveFilters(currentFilters);
  }, [currentFilters]);

  // Consome os parâmetros da URL uma única vez, para que um "voltar" do navegador
  // não traga de volta um filtro antigo por cima do que está guardado na sessão.
  useEffect(() => {
    if (window.location.search) {
      navigate("/library", { replace: true });
    }
  }, [navigate]);

  const query = trpc.library.list.useQuery({
    type,
    status,
    sort,
    q: q.trim() || undefined,
    favoritesOnly: favoritesOnly || undefined,
    genre: genre || undefined,
    yearFrom: yearFrom ? Number(yearFrom) : undefined,
    yearTo: yearTo ? Number(yearTo) : undefined,
    minRating: minRating ? Number(minRating) : undefined,
  });

  const activeFilters = countAdvancedFilters(currentFilters);

  const counts = query.data?.counts;
  const items = query.data?.items ?? [];

  const clearFilters = () => {
    setGenre("");
    setYearFrom("");
    setYearTo("");
    setMinRating("");
    setFavoritesOnly(false);
  };

  const resetFilters = () => {
    setType(DEFAULT_FILTERS.type);
    setStatus(DEFAULT_FILTERS.status);
    setQ(DEFAULT_FILTERS.q);
    clearFilters();
  };

  const filtersActive = hasActiveFilters(currentFilters);

  return (
    <div className="container space-y-6 pt-6">
      <PageHeader
        eyebrow="Sua estante"
        title="Minha biblioteca"
        description="Todos os títulos que você registrou, organizados do jeito que você lembra deles."
        actions={
          <Button asChild className="rounded-full">
            <Link href="/search">
              <Search size={15} /> Adicionar
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <CountCard label="Na estante" value={counts?.all ?? 0} tone="text-foreground" />
        <CountCard label="Assistidos" value={counts?.watched ?? 0} tone="text-amber" />
        <CountCard label="Assistindo" value={counts?.watching ?? 0} tone="text-sea" />
        <CountCard label="Favoritos" value={counts?.favorites ?? 0} tone="text-rosewood" />
      </div>

      <LibraryLists />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {TYPE_OPTIONS.map(option => (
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
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <div className="relative">
              <select
                value={sort}
                onChange={event => setSort(event.target.value as SortKey)}
                aria-label="Ordenar por"
                className="h-9 appearance-none rounded-full border border-border bg-card/60 pl-8 pr-3 text-xs text-foreground outline-none">
                {SORTS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ArrowUpDown
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className={cn(
                "relative flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs transition",
                activeFilters > 0
                  ? "border-amber/50 bg-amber/10 text-amber"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}>
              <SlidersHorizontal size={13} /> Filtros
              {activeFilters > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber px-1 text-[10px] font-semibold text-primary-foreground">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-card/50 px-3 py-2 focus-within:border-amber/50">
          <Search size={15} className="text-muted-foreground" />
          <input
            value={q}
            onChange={event => setQ(event.target.value)}
            placeholder="Filtrar por nome na sua estante"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/80"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Limpar filtro">
              <X size={14} className="text-muted-foreground" />
            </button>
          )}
        </div>

        {filtersActive && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber/30 bg-amber-soft/50 px-3 py-2">
            <p className="min-w-0 truncate text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Filtros ativos:</span>{" "}
              {describeActiveFilters(currentFilters).join(" · ")}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              aria-label="Limpar filtros"
              className="shrink-0 text-xs font-medium text-amber transition hover:underline">
              <span className="hidden sm:inline">Limpar filtros</span>
              <span className="sm:hidden">Limpar</span>
            </button>
          </div>
        )}

        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {STATUS_TABS.map(tab => {
            const count =
              tab.value === "all"
                ? counts?.all
                : counts?.[tab.value as "watched" | "watching" | "watchlist" | "dropped"];
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition",
                  status === tab.value
                    ? "bg-secondary font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}>
                {tab.label}
                <span className="text-[10px] text-muted-foreground">{count ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {query.isLoading && (
        <PosterGrid>
          <PosterSkeleton count={10} />
        </PosterGrid>
      )}

      {!query.isLoading && items.length === 0 && (
        <EmptyState
          icon={BookMarked}
          title={counts?.all ? "Nenhum título com esses filtros" : "Sua estante está vazia"}
          description={
            counts?.all
              ? "Tente outro status, gênero ou limpe os filtros para ver tudo de novo."
              : "Pesquise um filme ou série, escolha um status e ele aparece aqui — com capa e tudo."
          }
          action={
            counts?.all ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={resetFilters}>
                Limpar filtros
              </Button>
            ) : (
              <Button asChild className="rounded-full">
                <Link href="/search">Buscar o primeiro título</Link>
              </Button>
            )
          }
        />
      )}

      {items.length > 0 && (
        <PosterGrid>
          {items.map(row => {
            const progress = query.data?.progressByTitle[row.title.id];
            const percent =
              progress && progress.total > 0
                ? Math.round((progress.watched / progress.total) * 100)
                : undefined;
            return (
              <PosterCard
                key={row.title.id}
                title={row.title}
                status={row.item.status}
                rating={row.item.rating ? ratingToStars(row.item.rating) : null}
                progress={percent}
              />
            );
          })}
        </PosterGrid>
      )}

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Filtros</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="genre">Gênero</Label>
              <select
                id="genre"
                value={genre}
                onChange={event => setGenre(event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="">Todos os gêneros</option>
                {query.data?.genres.map(item => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="yearFrom">Ano de</Label>
                <Input
                  id="yearFrom"
                  inputMode="numeric"
                  placeholder="1920"
                  value={yearFrom}
                  onChange={event => setYearFrom(event.target.value.replace(/\D/g, "").slice(0, 4))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="yearTo">Ano até</Label>
                <Input
                  id="yearTo"
                  inputMode="numeric"
                  placeholder="2026"
                  value={yearTo}
                  onChange={event => setYearTo(event.target.value.replace(/\D/g, "").slice(0, 4))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="minRating">Nota mínima</Label>
              <select
                id="minRating"
                value={minRating}
                onChange={event => setMinRating(event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="">Qualquer nota</option>
                {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(value => (
                  <option key={value} value={value}>
                    {value.toString().replace(".", ",")} estrelas ou mais
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Somente favoritos</p>
                <p className="text-xs text-muted-foreground">Os títulos que você marcou com o coração.</p>
              </div>
              <Switch checked={favoritesOnly} onCheckedChange={setFavoritesOnly} />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="ghost" onClick={clearFilters}>
              Limpar
            </Button>
            <Button type="button" onClick={() => setFiltersOpen(false)}>
              Ver resultados
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CountCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/50 px-3.5 py-2.5">
      <p className={cn("font-display text-xl leading-none", tone)}>{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function LibraryLists() {
  const { data, isLoading } = trpc.lists.overview.useQuery();
  const lists = data ?? [];

  return (
    <section className="space-y-2.5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber">
            Coleções
          </p>
          <h2 className="font-display text-xl leading-tight">Suas listas</h2>
        </div>
        <Link
          href="/lists"
          className="flex items-center gap-1 pb-1 text-xs text-muted-foreground transition hover:text-foreground">
          {lists.length > 0 ? "Ver todas" : "Gerenciar"}
          <ArrowRight size={12} />
        </Link>
      </div>

      {isLoading && (
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="h-[132px] w-[172px] shrink-0 animate-pulse rounded-2xl bg-muted"
            />
          ))}
        </div>
      )}

      {!isLoading && lists.length === 0 && (
        <Link
          href="/lists"
          className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-4 py-3.5 transition hover:border-amber/50 hover:bg-card/70">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-soft text-amber">
            <ListPlus size={18} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium">Crie sua primeira lista</span>
            <span className="block text-xs text-muted-foreground">
              Junte títulos por tema, diretor, humor — e compartilhe se quiser.
            </span>
          </span>
        </Link>
      )}

      {!isLoading && lists.length > 0 && (
        <div className="no-scrollbar -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
          {lists.map(list => (
            <LibraryListCard
              key={list.id}
              id={list.id}
              name={list.name}
              itemCount={list.itemCount}
              isPublic={list.isPublic}
              posters={list.posters}
            />
          ))}
          <Link
            href="/lists"
            className="flex w-[118px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-muted-foreground transition hover:border-amber/50 hover:text-amber">
            <ListPlus size={20} />
            <span className="text-xs">Nova lista</span>
          </Link>
        </div>
      )}
    </section>
  );
}

function LibraryListCard({
  id,
  name,
  itemCount,
  isPublic,
  posters,
}: {
  id: number;
  name: string;
  itemCount: number;
  isPublic: boolean;
  posters: string[];
}) {
  return (
    <Link
      href={`/lists/${id}`}
      className="group w-[172px] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card/50 transition hover:border-amber/40">
      <div className="relative grid h-[86px] grid-cols-3 gap-px bg-muted">
        {posters.length > 0 ? (
          posters.map((path, index) => (
            <img
              key={`${path}-${index}`}
              src={posterUrl(path) ?? ""}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
            />
          ))
        ) : (
          <div className="col-span-3 flex items-center justify-center text-muted-foreground">
            <Sparkles size={20} />
          </div>
        )}
        <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur">
          {isPublic ? <Globe2 size={9} /> : <Lock size={9} />}
          {isPublic ? "Pública" : "Privada"}
        </span>
      </div>
      <div className="px-3 py-2">
        <p className="truncate text-[13px] font-medium leading-tight">{name}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {itemCount} {itemCount === 1 ? "título" : "títulos"}
        </p>
      </div>
    </Link>
  );
}
