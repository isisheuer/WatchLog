import type { Episode, Season, Title } from "../drizzle/schema";
import * as db from "./db";
import { getSeason, getTitleDetails, MediaType, TmdbError } from "./tmdb";

const STALE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SEASONS = 40;

function isStale(date: Date | string | null | undefined): boolean {
  if (!date) return true;
  const time = date instanceof Date ? date.getTime() : new Date(date).getTime();
  return !Number.isFinite(time) || Date.now() - time > STALE_MS;
}

/** Fetch TMDB metadata once and cache it locally, keyed by TMDB id. */
export async function ensureTitle(
  tmdbId: number,
  mediaType: MediaType,
  options: { refresh?: boolean } = {}
): Promise<Title> {
  const existing = await db.getTitleByTmdb(tmdbId, mediaType);
  const needsFetch = !existing || isStale(existing.metadataUpdatedAt) || options.refresh;
  if (!needsFetch && existing) return existing;

  try {
    const details = await getTitleDetails(tmdbId, mediaType);
    return await db.saveTitle(details);
  } catch (error) {
    // Keep serving cached metadata when TMDB is unreachable.
    if (existing) return existing;
    throw error;
  }
}

export async function ensureSeasons(
  title: Title,
  options: { refresh?: boolean } = {}
): Promise<{ seasons: Season[]; episodes: Episode[]; fetched: boolean }> {
  if (title.mediaType !== "tv") {
    return { seasons: [], episodes: [], fetched: false };
  }

  const existingSeasons = await db.getSeasons(title.id);
  const existingEpisodes = await db.getEpisodes(title.id);
  const expectedEpisodes = title.numberOfEpisodes ?? 0;
  const incomplete = existingEpisodes.length < expectedEpisodes;
  const stale = existingSeasons.length === 0 || isStale(title.metadataUpdatedAt);

  if (!options.refresh && !stale && !incomplete) {
    return { seasons: existingSeasons, episodes: existingEpisodes, fetched: false };
  }

  const totalSeasons = Math.min(
    title.numberOfSeasons ?? existingSeasons.length ?? 1,
    MAX_SEASONS
  );
  const seasonNumbers = Array.from({ length: Math.max(totalSeasons, 1) }, (_, i) => i + 1);
  const payloads = [];

  try {
    for (let index = 0; index < seasonNumbers.length; index += 4) {
      const batch = seasonNumbers.slice(index, index + 4);
      const results = await Promise.all(
        batch.map(number =>
          getSeason(title.tmdbId, number, title.runtime).catch(() => null)
        )
      );
      for (const result of results) {
        if (result) payloads.push(result);
      }
    }
  } catch (error) {
    if (existingSeasons.length === 0) throw error;
  }

  if (payloads.length > 0) {
    await db.saveSeasons(title.id, payloads);
  }

  return {
    seasons: await db.getSeasons(title.id),
    episodes: await db.getEpisodes(title.id),
    fetched: payloads.length > 0,
  };
}

export function isTmdbError(error: unknown): error is TmdbError {
  return error instanceof TmdbError;
}

/** Convert a TMDB failure into a message the interface can show directly. */
export function describeTmdbError(error: unknown): string {
  if (error instanceof TmdbError) return error.message;
  console.error("[TMDB]", error);
  return "Não foi possível carregar as informações do catálogo agora.";
}
