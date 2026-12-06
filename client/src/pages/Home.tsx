import { Link } from "wouter";
import {
  ArrowRight,
  Check,
  Clock3,
  Film,
  Flame,
  Loader2,
  NotebookPen,
  Play,
  Search,
  Sparkles,
  Tv,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { PosterCard, PosterRow } from "@/components/PosterCard";
import { RowSkeleton } from "@/components/Skeletons";
import { Stars } from "@/components/Stars";
import {
  backdropUrl,
  formatDate,
  greeting,
  posterSmall,
  ratingToStars,
} from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";

export default function Home() {
  const { user } = useAuth();
  const { data, isLoading, error } = trpc.home.overview.useQuery();
  const trending = trpc.catalog.trending.useQuery({ mediaType: "all", window: "week" });
  const popularMovies = trpc.catalog.popular.useQuery({ mediaType: "movie" });
  const popularTv = trpc.catalog.popular.useQuery({ mediaType: "tv" });
  const status = trpc.catalog.status.useQuery();
  const refresh = useRefresh();

  const markNext = trpc.episodes.set.useMutation({
    onSuccess: () => {
      refresh();
      toast.success("Episódio marcado como assistido.");
    },
    onError: err => toast.error(err.message),
  });

  const firstName = (user?.displayName ?? user?.name ?? "").split(" ")[0];
  const counts = data?.counts;
  const isEmpty = (counts?.titles ?? 0) === 0;

  return (
    <div className="pb-6">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_10%_0%,var(--amber-soft),transparent_60%)]" />
        <div className="container relative pb-2 pt-6 sm:pt-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber">
            {formatDate(new Date().toISOString(), "EEEE, d 'de' MMMM")}
          </p>
          <h1 className="font-display mt-2 text-balance text-[2rem] font-medium leading-[1.1] tracking-tight sm:text-5xl">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {isEmpty
              ? "Sua estante está pronta. Comece registrando o último filme que você viu."
              : counts
                ? `${counts.titles} títulos na estante · ${counts.watched} assistidos · ${counts.episodes} episódios marcados.`
                : "Carregando sua estante…"}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="lg" className="rounded-full">
              <Link href="/search">
                <Search size={16} /> Buscar um título
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link href="/diary">
                <NotebookPen size={16} /> Registrar no diário
              </Link>
            </Button>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <StatChip label="Assistidos" value={counts?.watched ?? 0} icon={Check} />
            <StatChip label="Assistindo" value={counts?.watching ?? 0} icon={Play} />
            <StatChip label="Na fila" value={counts?.watchlist ?? 0} icon={Clock3} />
            <StatChip label="Episódios" value={counts?.episodes ?? 0} icon={Tv} />
          </div>
        </div>
      </section>

      {error && (
        <div className="container mt-6">
          <div className="rounded-xl border border-rosewood/30 bg-rosewood/10 px-4 py-3 text-sm text-rosewood">
            Não foi possível carregar sua estante: {error.message}
          </div>
        </div>
      )}

      {isEmpty && !isLoading && <Onboarding configured={status.data?.configured ?? false} />}

      {isLoading && (
        <div className="mt-10 space-y-10">
          <RowSkeleton />
          <RowSkeleton />
        </div>
      )}

      {!isEmpty && (data?.continueWatching.length ?? 0) > 0 && (
        <section className="mt-9 space-y-3">
          <div className="flex items-end justify-between px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-lg font-medium tracking-tight sm:text-xl">
              Continue de onde parou
            </h2>
            <Link
              href="/library?status=watching"
              className="text-xs font-medium text-muted-foreground transition hover:text-amber">
              Ver tudo
            </Link>
          </div>
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-8">
            {data?.continueWatching.map(row => {
              const backdrop = backdropUrl(row.title.backdropPath ?? row.title.posterPath);
              const next = row.summary.nextEpisode;
              return (
                <article
                  key={row.title.id}
                  className="group relative w-[290px] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card sm:w-[340px]">
                  <Link href={`/title/${row.title.mediaType}/${row.title.tmdbId}`}>
                    <div className="relative aspect-[16/9] w-full bg-muted">
                      {backdrop ? (
                        <img
                          src={backdrop}
                          alt=""
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          <Film size={24} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                      <div className="absolute inset-x-3 bottom-2.5">
                        <p className="line-clamp-1 font-display text-base text-white">
                          {row.title.title}
                        </p>
                        <p className="text-[11px] text-white/75">
                          {row.summary.watchedCount} de {row.summary.airedEpisodes} episódios
                          {next
                            ? ` · T${next.seasonNumber} E${next.episodeNumber}`
                            : " · em dia"}
                        </p>
                      </div>
                    </div>
                  </Link>
                  <div className="h-[3px] w-full bg-muted">
                    <div
                      className="h-full bg-sea"
                      style={{ width: `${row.summary.percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <p className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
                      {next
                        ? next.name
                        : row.summary.totalEpisodes > 0
                          ? "Tudo assistido por aqui"
                          : "Abra a série para carregar os episódios"}
                    </p>
                    {next && (
                      <button
                        type="button"
                        disabled={markNext.isPending}
                        onClick={() =>
                          markNext.mutate({
                            titleId: row.title.id,
                            episodeId: next.id,
                            watched: true,
                          })
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sea/15 px-2.5 py-1 text-[11px] font-medium text-sea transition hover:bg-sea/25">
                        {markNext.isPending ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : (
                          <Check size={11} strokeWidth={3} />
                        )}
                        Marcar visto
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {(data?.watchlist.length ?? 0) > 0 && (
        <PosterRow
          className="mt-10"
          title="Sua fila"
          action={
            <Link
              href="/library?status=watchlist"
              className="text-xs font-medium text-muted-foreground transition hover:text-amber">
              Ver tudo
            </Link>
          }>
          {data?.watchlist.map(row => (
            <PosterCard
              key={row.title.id}
              className="w-32 shrink-0 snap-start sm:w-36"
              title={row.title}
              rating={row.item.rating ? ratingToStars(row.item.rating) : null}
            />
          ))}
        </PosterRow>
      )}

      {(data?.recentlyWatched.length ?? 0) > 0 && (
        <PosterRow
          className="mt-10"
          title="Assistidos recentemente"
          action={
            <Link
              href="/library?status=watched"
              className="text-xs font-medium text-muted-foreground transition hover:text-amber">
              Ver tudo
            </Link>
          }>
          {data?.recentlyWatched.map(row => (
            <PosterCard
              key={row.title.id}
              className="w-32 shrink-0 snap-start sm:w-36"
              title={row.title}
              rating={row.item.rating ? ratingToStars(row.item.rating) : null}
            />
          ))}
        </PosterRow>
      )}

      {(data?.recentEntries.length ?? 0) > 0 && (
        <section className="mt-10">
          <div className="flex items-end justify-between px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-lg font-medium tracking-tight sm:text-xl">
              Últimos registros
            </h2>
            <Link
              href="/diary"
              className="text-xs font-medium text-muted-foreground transition hover:text-amber">
              Abrir diário
            </Link>
          </div>
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-8">
            {data?.recentEntries.map(row => (
              <Link
                key={row.entry.id}
                href={`/title/${row.title.mediaType}/${row.title.tmdbId}`}
                className="flex w-[260px] shrink-0 gap-3 rounded-xl border border-border bg-card/60 p-2.5 transition hover:border-amber/30">
                {posterSmall(row.title.posterPath) ? (
                  <img
                    src={posterSmall(row.title.posterPath) ?? ""}
                    alt=""
                    className="h-16 w-11 rounded-md object-cover"
                  />
                ) : (
                  <div className="h-16 w-11 rounded-md bg-muted" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{row.title.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(row.entry.watchedAt, "d MMM")}
                    {row.entry.isRewatch ? " · reassistida" : ""}
                  </p>
                  <Stars value={ratingToStars(row.entry.rating)} size={11} className="mt-1" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(data?.recommendations.length ?? 0) > 0 && (
        <PosterRow
          className="mt-10"
          title={
            data?.recommendationAnchor
              ? `Porque você gostou de ${data.recommendationAnchor.title}`
              : "Para você"
          }
          action={<Sparkles size={16} className="text-amber" />}>
          {data?.recommendations.map(hit => (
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

      <section className="mt-12">
        <div className="flex items-end justify-between px-4 sm:px-6 lg:px-8">
          <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight sm:text-xl">
            <Flame size={18} className="text-amber" /> Em alta no TMDB
          </h2>
          <Link
            href="/search"
            className="text-xs font-medium text-muted-foreground transition hover:text-amber">
            Explorar
          </Link>
        </div>

        {status.data && !status.data.configured && (
          <div className="container mt-3">
            <div className="rounded-xl border border-amber/30 bg-amber/10 px-4 py-3 text-xs leading-relaxed text-foreground/90">
              <strong className="font-semibold">Falta um passo:</strong> adicione a chave do TMDB
              nas configurações do projeto para importar novos filmes e séries. Sua biblioteca
              atual continua funcionando normalmente.
            </div>
          </div>
        )}

        {trending.isLoading ? (
          <RowSkeleton />
        ) : (
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-8">
            {trending.data?.items.slice(0, 18).map(hit => (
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
          </div>
        )}
      </section>

      {(popularMovies.data?.items.length ?? 0) > 0 && (
        <PosterRow className="mt-10" title="Filmes populares">
          {popularMovies.data?.items.slice(0, 18).map(hit => (
            <PosterCard
              key={`movie-${hit.tmdbId}`}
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

      {(popularTv.data?.items.length ?? 0) > 0 && (
        <PosterRow className="mt-10" title="Séries em alta">
          {popularTv.data?.items.slice(0, 18).map(hit => (
            <PosterCard
              key={`tv-${hit.tmdbId}`}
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
    </div>
  );
}

function StatChip({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Check;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card/50 px-3.5 py-3">
      <Icon size={16} className="text-amber" strokeWidth={1.8} />
      <div>
        <p className="font-display text-xl leading-none">{value}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function Onboarding({ configured }: { configured: boolean }) {
  const steps = [
    {
      icon: Search,
      title: "Encontre o título",
      text: "Pesquise pelo nome em português. Capa, sinopse e elenco vêm prontos do TMDB.",
    },
    {
      icon: Play,
      title: "Escolha o status",
      text: "Já assisti, quero assistir, assistindo ou abandonei — um toque em cada.",
    },
    {
      icon: NotebookPen,
      title: "Registre a experiência",
      text: "Nota de 0 a 5, resenha, plataforma e data. Reassistidas ficam separadas.",
    },
  ];

  return (
    <section className="container mt-8">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card/60 p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_100%_at_100%_0%,var(--amber-soft),transparent_60%)]" />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber">
            Primeira sessão
          </p>
          <h2 className="font-display mt-1 text-xl sm:text-2xl">
            Três passos para a estante ganhar vida.
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber/15 text-xs font-semibold text-amber">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {step.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {!configured && (
            <p className="mt-5 rounded-lg border border-amber/30 bg-amber/10 px-3 py-2 text-[11px] leading-relaxed">
              A chave do TMDB ainda não está configurada — a busca de novos títulos depende dela.
            </p>
          )}
          <div className="mt-5">
            <Button asChild className="rounded-full">
              <Link href="/search">
                Começar pela busca <ArrowRight size={15} />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
