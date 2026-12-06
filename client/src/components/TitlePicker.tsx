import { useEffect, useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { posterSmall, type MediaType } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

export type PickedTitle = {
  id: number;
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  year: number | null;
};

export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function TitlePicker({
  value,
  onChange,
  placeholder = "Buscar um filme ou série…",
}: {
  value: PickedTitle | null;
  onChange: (title: PickedTitle | null) => void;
  placeholder?: string;
}) {
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const debounced = useDebounced(term);
  const utils = trpc.useUtils();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const search = trpc.catalog.search.useQuery(
    { query: debounced, type: "multi" },
    { enabled: debounced.trim().length >= 2 && open }
  );

  const status = trpc.catalog.status.useQuery();
  const hits = useMemo(() => search.data?.hits.slice(0, 8) ?? [], [search.data]);

  const pick = async (hit: { tmdbId: number; mediaType: MediaType }) => {
    const key = `${hit.mediaType}-${hit.tmdbId}`;
    setLoadingId(key);
    try {
      const details = await utils.catalog.details.fetch({
        tmdbId: hit.tmdbId,
        mediaType: hit.mediaType,
      });
      onChange({
        id: details.title.id,
        tmdbId: details.title.tmdbId,
        mediaType: details.title.mediaType,
        title: details.title.title,
        posterPath: details.title.posterPath,
        year: details.title.year,
      });
      setOpen(false);
      setTerm("");
    } finally {
      setLoadingId(null);
    }
  };

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-2.5">
        {posterSmall(value.posterPath) ? (
          <img
            src={posterSmall(value.posterPath) ?? ""}
            alt=""
            className="h-14 w-10 rounded-md object-cover"
          />
        ) : (
          <div className="h-14 w-10 rounded-md bg-muted" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{value.title}</p>
          <p className="text-xs text-muted-foreground">
            {value.year ?? "—"} · {value.mediaType === "tv" ? "Série" : "Filme"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-foreground">
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card/60 px-3 py-2.5 focus-within:border-amber/50">
        <Search size={15} className="text-muted-foreground" />
        <input
          value={term}
          onChange={event => {
            setTerm(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/80"
        />
        {search.isFetching && <Loader2 size={14} className="animate-spin text-muted-foreground" />}
      </div>

      {open && debounced.trim().length >= 2 && (
        <div className="absolute z-50 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl">
          {status.data && !status.data.configured && (
            <p className="px-3 py-4 text-xs text-muted-foreground">
              A chave do TMDB ainda não foi configurada no servidor.
            </p>
          )}
          {search.error && (
            <p className="px-3 py-4 text-xs text-rosewood">{search.error.message}</p>
          )}
          {!search.isFetching && !search.error && hits.length === 0 && (
            <p className="px-3 py-4 text-xs text-muted-foreground">Nenhum título encontrado.</p>
          )}
          {hits.map(hit => (
            <button
              key={`${hit.mediaType}-${hit.tmdbId}`}
              type="button"
              onClick={() => void pick(hit)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-accent/70"
              )}>
              {posterSmall(hit.posterPath) ? (
                <img
                  src={posterSmall(hit.posterPath) ?? ""}
                  alt=""
                  className="h-14 w-10 rounded object-cover"
                />
              ) : (
                <div className="h-14 w-10 rounded bg-muted" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{hit.title}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {hit.year ?? "—"} · {hit.mediaType === "tv" ? "Série" : "Filme"}
                </span>
              </span>
              {loadingId === `${hit.mediaType}-${hit.tmdbId}` && (
                <Loader2 size={14} className="animate-spin text-amber" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
