import type { Episode, Title, WatchEntry } from "../drizzle/schema";
import type { DiaryRow, LibraryRow } from "./db";

export type StatsInput = {
  library: LibraryRow[];
  diary: DiaryRow[];
  progress: Array<{ episodeId: number; titleId: number; watchedAt: string | null }>;
  episodes: Episode[];
  year: number;
};

export type StatsResult = {
  totals: {
    movies: number;
    series: number;
    episodes: number;
    hours: number;
    avgRating: number | null;
    ratedTitles: number;
    dropped: number;
    favorites: number;
    watchlist: number;
    watching: number;
    entries: number;
    thisYearEntries: number;
  };
  genres: Array<{ name: string; count: number }>;
  directors: Array<{ name: string; count: number }>;
  actors: Array<{ name: string; count: number }>;
  topRated: Array<{ title: Title; rating: number }>;
  byYear: Array<{ year: number; entries: number; titles: number; avgRating: number | null }>;
  monthly: Array<{ month: number; entries: number; hours: number }>;
};

const FALLBACK_MOVIE_RUNTIME = 100;
const FALLBACK_EPISODE_RUNTIME = 42;

function topCounts(values: string[], limit = 8) {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"))
    .slice(0, limit);
}

export function computeStats(input: StatsInput): StatsResult {
  const { library, diary, progress, episodes, year } = input;
  const episodeById = new Map(episodes.map(episode => [episode.id, episode]));
  const watchedRows = library.filter(row => row.item.status === "watched");

  const movies = watchedRows.filter(row => row.title.mediaType === "movie");
  // Séries são contadas como "registradas" (qualquer status), como no documento.
  const series = library.filter(row => row.title.mediaType === "tv");

  const movieMinutes = movies.reduce(
    (total, row) => total + (row.title.runtime ?? FALLBACK_MOVIE_RUNTIME),
    0
  );
  const episodeMinutes = progress.reduce((total, row) => {
    const episode = episodeById.get(row.episodeId);
    return total + (episode?.runtime ?? FALLBACK_EPISODE_RUNTIME);
  }, 0);

  const ratings = library
    .map(row => row.item.rating)
    .filter((rating): rating is number => typeof rating === "number" && rating > 0);
  const avgRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length / 2) * 10) / 10
      : null;

  const watchedTitles = library.filter(
    row => row.item.status === "watched" || row.item.status === "watching"
  );
  const genreValues = watchedTitles.flatMap(row => row.title.genres ?? []);
  const directorValues = watchedTitles.flatMap(row => row.title.directors ?? []);
  const castValues = watchedTitles.flatMap(row => row.title.cast ?? []);

  const topRated = library
    .filter(row => typeof row.item.rating === "number" && row.item.rating > 0)
    .sort((a, b) => (b.item.rating ?? 0) - (a.item.rating ?? 0))
    .slice(0, 6)
    .map(row => ({ title: row.title, rating: (row.item.rating ?? 0) / 2 }));

  const byYearMap = new Map<
    number,
    { entries: number; titles: Set<number>; ratings: number[] }
  >();
  for (const row of diary) {
    const entryYear = Number(row.entry.watchedAt.slice(0, 4));
    if (!Number.isFinite(entryYear)) continue;
    const bucket = byYearMap.get(entryYear) ?? {
      entries: 0,
      titles: new Set<number>(),
      ratings: [],
    };
    bucket.entries += 1;
    bucket.titles.add(row.entry.titleId);
    if (typeof row.entry.rating === "number" && row.entry.rating > 0) {
      bucket.ratings.push(row.entry.rating);
    }
    byYearMap.set(entryYear, bucket);
  }

  const byYear = Array.from(byYearMap.entries())
    .map(([entryYear, bucket]) => ({
      year: entryYear,
      entries: bucket.entries,
      titles: bucket.titles.size,
      avgRating:
        bucket.ratings.length > 0
          ? Math.round(
              (bucket.ratings.reduce((a, b) => a + b, 0) / bucket.ratings.length / 2) * 10
            ) / 10
          : null,
    }))
    .sort((a, b) => b.year - a.year)
    .slice(0, 8);

  const monthly = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    entries: 0,
    hours: 0,
  }));
  for (const row of diary) {
    const entryYear = Number(row.entry.watchedAt.slice(0, 4));
    const month = Number(row.entry.watchedAt.slice(5, 7));
    if (entryYear !== year || !Number.isFinite(month)) continue;
    const bucket = monthly[month - 1];
    bucket.entries += 1;
    const runtime =
      row.title.mediaType === "movie"
        ? row.title.runtime ?? FALLBACK_MOVIE_RUNTIME
        : FALLBACK_EPISODE_RUNTIME;
    bucket.hours += runtime / 60;
  }

  const thisYearEntries = diary.filter(
    (row: DiaryRow) => Number(row.entry.watchedAt.slice(0, 4)) === year
  ).length;

  return {
    totals: {
      movies: movies.length,
      series: series.length,
      episodes: progress.length,
      hours: Math.round(((movieMinutes + episodeMinutes) / 60) * 10) / 10,
      avgRating,
      ratedTitles: ratings.length,
      dropped: library.filter(row => row.item.status === "dropped").length,
      favorites: library.filter(row => row.item.isFavorite).length,
      watchlist: library.filter(row => row.item.status === "watchlist").length,
      watching: library.filter(row => row.item.status === "watching").length,
      entries: diary.length,
      thisYearEntries,
    },
    genres: topCounts(genreValues),
    directors: topCounts(directorValues),
    actors: topCounts(castValues),
    topRated,
    byYear,
    monthly: monthly.map(bucket => ({
      ...bucket,
      hours: Math.round(bucket.hours * 10) / 10,
    })),
  };
}

export function entryHours(entry: WatchEntry, title: Title): number {
  const runtime = title.mediaType === "movie" ? title.runtime ?? 100 : 42;
  return runtime / 60;
}
