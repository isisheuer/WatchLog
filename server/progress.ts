import type { Episode } from "../drizzle/schema";

export type ProgressSummary = {
  watchedCount: number;
  totalEpisodes: number;
  airedEpisodes: number;
  percent: number;
  nextEpisode: Episode | null;
  lastWatchedAt: string | null;
  completed: boolean;
};

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Progress is always derived from the episodes actually marked, never guessed. */
export function summarizeProgress(
  episodes: Episode[],
  progress: Array<{ episodeId: number; watchedAt: string | null }>
): ProgressSummary {
  const today = todayIso();
  const watchedMap = new Map(progress.map(row => [row.episodeId, row.watchedAt]));
  const sorted = [...episodes].sort(
    (a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber
  );
  const aired = sorted.filter(episode => !episode.airDate || episode.airDate <= today);
  const watched = sorted.filter(episode => watchedMap.has(episode.id));
  const nextEpisode = aired.find(episode => !watchedMap.has(episode.id)) ?? null;
  const lastWatchedAt =
    progress
      .map(row => row.watchedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? null;

  return {
    watchedCount: watched.length,
    totalEpisodes: sorted.length,
    airedEpisodes: aired.length,
    percent:
      aired.length > 0 ? Math.round((watched.length / aired.length) * 100) : 0,
    nextEpisode,
    lastWatchedAt,
    completed: aired.length > 0 && watched.length >= aired.length,
  };
}
