import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import {
  Calendar,
  Check,
  ChevronDown,
  Clapperboard,
  Clock3,
  ExternalLink,
  Layers,
  ListPlus,
  Loader2,
  MoreHorizontal,
  NotebookPen,
  PlayCircle,
  RefreshCw,
  Star,
  Trash2,
  Tv,
} from "lucide-react";
import { toast } from "sonner";
import NotFound from "@/pages/NotFound";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AddToListDialog } from "@/components/AddToListDialog";
import { DiaryEntryDialog } from "@/components/DiaryEntryDialog";
import { FavoriteButton } from "@/components/FavoriteButton";
import { PosterCard, PosterRow } from "@/components/PosterCard";
import { RatingEditor } from "@/components/RatingEditor";
import { Skeleton } from "@/components/Skeletons";
import { Stars } from "@/components/Stars";
import { StatusPicker } from "@/components/StatusPicker";
import {
  backdropUrl,
  formatDate,
  formatRuntime,
  posterUrl,
  ratingToStars,
  stillUrl,
  type MediaType,
} from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import { cn } from "@/lib/utils";

export default function TitleDetail() {
  const params = useParams<{ mediaType: string; tmdbId: string }>();
  const mediaType: MediaType = params.mediaType === "tv" ? "tv" : "movie";
  const tmdbId = Number(params.tmdbId);

  const utils = trpc.useUtils();
  const refresh = useRefresh();
  const details = trpc.catalog.details.useQuery(
    { tmdbId, mediaType },
    { enabled: Number.isFinite(tmdbId) && tmdbId > 0, retry: 1 }
  );

  const [listOpen, setListOpen] = useState(false);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const remove = trpc.library.remove.useMutation({
    onSuccess: () => {
      toast.success("Título removido da biblioteca.");
      refresh();
      setConfirmRemove(false);
    },
    onError: error => toast.error(error.message),
  });

  if (details.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-56 w-full rounded-none sm:h-80" />
        <div className="container flex gap-4">
          <Skeleton className="h-40 w-28 rounded-xl" />
          <div className="flex-1 space-y-3 pt-4">
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (details.error) {
    if (details.error.data?.code === "NOT_FOUND") return <NotFound />;
    return (
      <div className="container py-10">
        <div className="rounded-xl border border-rosewood/30 bg-rosewood/10 p-5">
          <h1 className="font-display text-xl">Não foi possível abrir este título</h1>
          <p className="mt-1 text-sm text-rosewood">{details.error.message}</p>
          <Button
            className="mt-4 rounded-full"
            variant="outline"
            onClick={() => void details.refetch()}>
            <RefreshCw size={14} /> Tentar de novo
          </Button>
        </div>
      </div>
    );
  }

  const data = details.data;
  if (!data) return null;

  const { title, libraryItem, progress, recommendations } = data;
  const isTv = title.mediaType === "tv";
  const backdrop = backdropUrl(title.backdropPath);
  const poster = posterUrl(title.posterPath);

  const meta = [
    title.year ? String(title.year) : null,
    isTv
      ? title.numberOfSeasons
        ? `${title.numberOfSeasons} temporada${title.numberOfSeasons > 1 ? "s" : ""}`
        : null
      : formatRuntime(title.runtime),
    title.seriesStatus ?? null,
  ].filter(Boolean);

  return (
    <div className="pb-8">
      <div className="relative">
        <div className="relative h-[240px] w-full overflow-hidden bg-muted sm:h-[360px]">
          {backdrop ? (
            <img src={backdrop} alt="" className="h-full w-full object-cover object-top" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-muted to-secondary" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/70 via-transparent to-transparent" />
        </div>
      </div>

      <div className="container -mt-24 sm:-mt-32">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="relative w-32 shrink-0 sm:w-44">
            {poster ? (
              <img
                src={poster}
                alt={`Pôster de ${title.title}`}
                className="aspect-[2/3] w-full rounded-xl object-cover shadow-2xl shadow-black/40 ring-1 ring-white/10"
              />
            ) : (
              <div className="flex aspect-[2/3] w-full items-center justify-center rounded-xl bg-muted">
                <Clapperboard size={28} className="text-muted-foreground" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2 pb-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber">
              {isTv ? "Série" : "Filme"}
              {title.originalTitle && title.originalTitle !== title.title
                ? ` · ${title.originalTitle}`
                : ""}
            </p>
            <h1 className="font-display text-balance text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
              {title.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {meta.map(item => (
                <span key={item}>{item}</span>
              ))}
              {title.tmdbRating && (
                <span className="inline-flex items-center gap-1 text-amber">
                  <Star size={12} fill="currentColor" strokeWidth={0} />
                  {title.tmdbRating}
                  <span className="text-muted-foreground">TMDB</span>
                </span>
              )}
            </div>
            {(title.genres ?? []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(title.genres ?? []).map(genre => (
                  <Link
                    key={genre}
                    href={`/library?genre=${encodeURIComponent(genre)}`}
                    className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground transition hover:border-amber/40 hover:text-foreground">
                    {genre}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <StatusPicker titleId={title.id} current={libraryItem?.status ?? null} />
          <FavoriteButton
            titleId={title.id}
            isFavorite={libraryItem?.isFavorite ?? false}
            hasItem={Boolean(libraryItem)}
            withLabel
          />
          <button
            type="button"
            onClick={() => setListOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground">
            <ListPlus size={13} /> Lista
          </button>
          <button
            type="button"
            onClick={() => setDiaryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground">
            <NotebookPen size={13} /> Diário
          </button>
          {libraryItem && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Mais opções"
                  className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
                  <MoreHorizontal size={17} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="text-rosewood focus:text-rosewood"
                  onClick={() => setConfirmRemove(true)}>
                  <Trash2 size={14} /> Remover da biblioteca
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-8">
            {title.tagline && (
              <p className="font-display text-lg italic text-muted-foreground">“{title.tagline}”</p>
            )}

            <section className="space-y-2">
              <h2 className="font-display text-lg">Sinopse</h2>
              <p className="text-[15px] leading-relaxed text-foreground/85">
                {title.overview || "Ainda não há sinopse em português para este título."}
              </p>
            </section>

            {isTv && (
              <SeriesSection
                titleId={title.id}
                numberOfSeasons={title.numberOfSeasons}
                onFetched={() => void utils.catalog.details.invalidate()}
              />
            )}

            <RatingEditor
              titleId={title.id}
              rating={libraryItem?.rating ?? null}
              review={libraryItem?.review ?? null}
              hasItem={Boolean(libraryItem)}
            />

            <section className="space-y-3">
              <h2 className="font-display text-lg">Seus registros deste título</h2>
              <TitleEntries titleId={title.id} />
            </section>
          </div>

          <aside className="space-y-6">
            <div className="rounded-2xl border border-border bg-card/50 p-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Ficha técnica
              </h2>
              <dl className="mt-3 space-y-3 text-sm">
                <InfoRow icon={Calendar} label="Lançamento" value={formatDate(title.releaseDate, "d MMM yyyy")} />
                <InfoRow
                  icon={Clock3}
                  label={isTv ? "Duração média" : "Duração"}
                  value={formatRuntime(title.runtime)}
                />
                {isTv && (
                  <InfoRow
                    icon={Layers}
                    label="Episódios"
                    value={String(title.numberOfEpisodes ?? "—")}
                  />
                )}
                {isTv && (
                  <InfoRow
                    icon={PlayCircle}
                    label="Progresso"
                    value={
                      progress.totalEpisodes > 0
                        ? `${progress.watchedCount}/${progress.totalEpisodes}`
                        : "Sem episódios carregados"
                    }
                  />
                )}
                {(title.directors ?? []).length > 0 && (
                  <InfoRow
                    icon={Clapperboard}
                    label={isTv ? "Criação" : "Direção"}
                    value={(title.directors ?? []).join(", ")}
                  />
                )}
                {title.homepage && (
                  <div className="flex gap-2 text-xs">
                    <ExternalLink size={14} className="mt-0.5 shrink-0 text-muted-foreground" />
                    <a
                      href={title.homepage}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="truncate text-muted-foreground underline-offset-2 hover:text-amber hover:underline">
                      Site oficial
                    </a>
                  </div>
                )}
              </dl>
            </div>

            {(title.cast ?? []).length > 0 && (
              <div className="rounded-2xl border border-border bg-card/50 p-4">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Elenco
                </h2>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {(title.cast ?? []).slice(0, 10).map(person => (
                    <li key={person} className="text-foreground/85">
                      {person}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>

      {recommendations.length > 0 && (
        <PosterRow className="mt-12" title="Parecidos com este">
          {recommendations.map(hit => (
            <PosterCard
              key={`${hit.mediaType}-${hit.tmdbId}`}
              className="w-32 shrink-0 snap-start sm:w-36"
              title={{
                tmdbId: hit.tmdbId,
                mediaType: hit.mediaType,
                title: hit.title,
                posterPath: hit.posterPath,
                year: hit.year,
              }}
            />
          ))}
        </PosterRow>
      )}

      <AddToListDialog open={listOpen} onOpenChange={setListOpen} titleId={title.id} />

      <DiaryEntryDialog
        open={diaryOpen}
        onOpenChange={setDiaryOpen}
        fixedTitle={{
          id: title.id,
          tmdbId: title.tmdbId,
          mediaType: title.mediaType,
          title: title.title,
          posterPath: title.posterPath,
          year: title.year,
        }}
      />

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{title.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              O título sai da biblioteca. Os registros do diário e o progresso dos episódios são
              mantidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => remove.mutate({ titleId: title.id })}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Calendar;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-2">
      <Icon size={14} className="mt-0.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <dt className="text-[11px] text-muted-foreground">{label}</dt>
        <dd className="text-[13px] leading-snug">{value}</dd>
      </div>
    </div>
  );
}

function SeriesSection({
  titleId,
  numberOfSeasons,
  onFetched,
}: {
  titleId: number;
  numberOfSeasons: number | null;
  onFetched: () => void;
}) {
  const seasons = trpc.catalog.seasons.useQuery({ titleId });
  const refresh = useRefresh();
  const [openSeason, setOpenSeason] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<{
    seasonNumber: number;
    watched: boolean;
    count: number;
  } | null>(null);

  const watchedIds = useMemo(
    () => new Set(seasons.data?.progress.map(row => row.episodeId) ?? []),
    [seasons.data?.progress]
  );
  const [localWatched, setLocalWatched] = useState<Set<number>>(new Set());

  useEffect(() => {
    setLocalWatched(new Set(watchedIds));
  }, [watchedIds]);

  useEffect(() => {
    if (seasons.data?.fetched) onFetched();
  }, [seasons.data?.fetched, onFetched]);

  const toggleEpisode = trpc.episodes.set.useMutation({
    onSuccess: () => {
      refresh();
    },
    onError: error => {
      toast.error(error.message);
      setLocalWatched(new Set(watchedIds));
    },
  });

  const setSeason = trpc.episodes.setSeason.useMutation({
    onSuccess: result => {
      toast.success(
        result.episodes
          ? `${result.episodes} episódios atualizados.`
          : "Temporada atualizada."
      );
      refresh();
      void seasons.refetch();
    },
    onError: error => toast.error(error.message),
  });

  if (seasons.isLoading) {
    return (
      <section className="space-y-3">
        <h2 className="font-display text-lg">Temporadas e episódios</h2>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card/50 px-4 py-5 text-sm text-muted-foreground">
          <Loader2 size={15} className="animate-spin text-amber" /> Buscando episódios no TMDB…
        </div>
      </section>
    );
  }

  if (seasons.error) {
    return (
      <section className="space-y-3">
        <h2 className="font-display text-lg">Temporadas e episódios</h2>
        <div className="rounded-xl border border-rosewood/30 bg-rosewood/10 px-4 py-3 text-sm text-rosewood">
          {seasons.error.message}
        </div>
      </section>
    );
  }

  const list = seasons.data?.seasons ?? [];
  const episodes = seasons.data?.episodes ?? [];
  const totalEpisodes = episodes.length;
  const watchedCount = localWatched.size;
  const percent = totalEpisodes > 0 ? Math.round((watchedCount / totalEpisodes) * 100) : 0;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-lg">Temporadas e episódios</h2>
        <span className="text-[11px] text-muted-foreground">
          {numberOfSeasons ? `${numberOfSeasons} temporadas` : ""}
        </span>
      </div>

      <div className="rounded-2xl border border-border bg-card/50 p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">
            {watchedCount} de {totalEpisodes} episódios
          </p>
          <p className="text-[11px] text-muted-foreground">{percent}%</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-sea" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="space-y-2">
        {list.map(season => {
          const seasonEpisodes = episodes.filter(
            episode => episode.seasonNumber === season.seasonNumber
          );
          const seasonWatched = seasonEpisodes.filter(episode =>
            localWatched.has(episode.id)
          ).length;
          const isOpen = openSeason === season.seasonNumber;
          const complete = seasonEpisodes.length > 0 && seasonWatched === seasonEpisodes.length;

          return (
            <div key={season.id} className="overflow-hidden rounded-xl border border-border bg-card/40">
              <button
                type="button"
                onClick={() => setOpenSeason(isOpen ? null : season.seasonNumber)}
                className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-accent/30">
                {season.posterPath ? (
                  <img
                    src={posterUrl(season.posterPath) ?? ""}
                    alt=""
                    className="h-16 w-11 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-11 items-center justify-center rounded-md bg-muted">
                    <Tv size={16} className="text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {season.name || `Temporada ${season.seasonNumber}`}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {season.episodeCount} episódios
                    {season.airDate ? ` · ${season.airDate.slice(0, 4)}` : ""} · {seasonWatched}{" "}
                    vistos
                  </p>
                  <div className="mt-1.5 h-1 w-full max-w-[180px] overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", complete ? "bg-amber" : "bg-sea")}
                      style={{
                        width: `${
                          seasonEpisodes.length
                            ? (seasonWatched / seasonEpisodes.length) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={event => {
                      event.stopPropagation();
                      setConfirm({
                        seasonNumber: season.seasonNumber,
                        watched: !complete,
                        count: seasonEpisodes.length,
                      });
                    }}
                    onKeyDown={event => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        setConfirm({
                          seasonNumber: season.seasonNumber,
                          watched: !complete,
                          count: seasonEpisodes.length,
                        });
                      }
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition",
                      complete
                        ? "border-amber/40 bg-amber/10 text-amber"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}>
                    {complete ? <Check size={11} /> : null}
                    {complete ? "Completa" : "Marcar temporada"}
                  </span>
                  <ChevronDown
                    size={16}
                    className={cn(
                      "text-muted-foreground transition",
                      isOpen && "rotate-180"
                    )}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-border">
                  {seasonEpisodes.map(episode => {
                    const watched = localWatched.has(episode.id);
                    return (
                      <div
                        key={episode.id}
                        className="flex items-center gap-3 border-b border-border/60 px-3 py-2.5 last:border-b-0">
                        <button
                          type="button"
                          aria-label={
                            watched
                              ? `Desmarcar ${episode.name}`
                              : `Marcar ${episode.name} como assistido`
                          }
                          onClick={() => {
                            const next = new Set(localWatched);
                            if (watched) next.delete(episode.id);
                            else next.add(episode.id);
                            setLocalWatched(next);
                            toggleEpisode.mutate({
                              titleId,
                              episodeId: episode.id,
                              watched: !watched,
                            });
                          }}
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition",
                            watched
                              ? "border-amber bg-amber text-primary-foreground"
                              : "border-border text-muted-foreground hover:border-amber/50"
                          )}>
                          {watched ? <Check size={14} strokeWidth={3} /> : null}
                        </button>
                        {episode.stillPath ? (
                          <img
                            src={stillUrl(episode.stillPath) ?? ""}
                            alt=""
                            className="hidden h-12 w-20 rounded object-cover sm:block"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px]">
                            <span className="text-muted-foreground">
                              T{episode.seasonNumber}E{String(episode.episodeNumber).padStart(2, "0")}
                            </span>{" "}
                            {episode.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {episode.airDate ? formatDate(episode.airDate, "d MMM yyyy") : "sem data"}
                            {episode.runtime ? ` · ${episode.runtime} min` : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {seasonEpisodes.length === 0 && (
                    <p className="px-3 py-4 text-xs text-muted-foreground">
                      Nenhum episódio disponível para esta temporada.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <AlertDialog open={Boolean(confirm)} onOpenChange={open => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.watched ? "Marcar a temporada inteira?" : "Desmarcar a temporada inteira?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.watched
                ? `Os ${confirm?.count} episódios desta temporada serão marcados como assistidos com a data de hoje. Você pode desmarcar episódios individualmente depois.`
                : `Os ${confirm?.count} episódios desta temporada serão desmarcados. O histórico de datas desses episódios será removido.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                confirm &&
                setSeason.mutate({
                  titleId,
                  seasonNumber: confirm.seasonNumber,
                  watched: confirm.watched,
                })
              }>
              {confirm?.watched ? "Marcar temporada" : "Desmarcar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function TitleEntries({ titleId }: { titleId: number }) {
  const { data } = trpc.diary.list.useQuery({ limit: 500 });
  const [editing, setEditing] = useState<{
    id: number;
    titleId: number;
    watchedAt: string;
    rating: number | null;
    review: string | null;
    platform: string | null;
    isRewatch: boolean;
    title: {
      title: string;
      posterPath: string | null;
      year: number | null;
      mediaType: MediaType;
      tmdbId: number;
    };
  } | null>(null);

  const entries = (data ?? []).filter(row => row.title.id === titleId);

  if (entries.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
        Nenhum registro ainda. Use o botão <strong>Diário</strong> para guardar a primeira sessão.
      </p>
    );
  }

  return (
    <>
      <ul className="space-y-2">
        {entries.map(({ entry, title }) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => setEditing({ ...entry, title })}
              className="flex w-full items-start gap-3 rounded-xl border border-border bg-card/40 px-3 py-2.5 text-left transition hover:border-amber/30">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  {formatDate(entry.watchedAt, "d MMM yyyy")}
                  {entry.platform ? ` · ${entry.platform}` : ""}
                  {entry.isRewatch ? " · reassistida" : ""}
                </p>
                {entry.rating ? (
                  <Stars value={ratingToStars(entry.rating)} size={12} className="mt-1" />
                ) : null}
                {entry.review && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground/80">
                    “{entry.review}”
                  </p>
                )}
              </div>
              <span className="text-[11px] text-muted-foreground">editar</span>
            </button>
          </li>
        ))}
      </ul>

      <DiaryEntryDialog
        open={Boolean(editing)}
        onOpenChange={open => !open && setEditing(null)}
        entry={editing}
      />
    </>
  );
}
