/**
 * TMDB client. Runs only on the server so the API key never reaches the browser.
 * Uses pt-BR metadata with an automatic en-US fallback for empty fields.
 */

const TMDB_BASE = "https://api.themoviedb.org/3";
const DEFAULT_LANGUAGE = "pt-BR";
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 600;

export type MediaType = "movie" | "tv";

export class TmdbError extends Error {
  constructor(
    message: string,
    public code: "TMDB_NOT_CONFIGURED" | "TMDB_UNAVAILABLE" | "TMDB_NOT_FOUND"
  ) {
    super(message);
  }
}

const cache = new Map<string, { expires: number; data: unknown }>();

function readCredential(): { bearer?: string; apiKey?: string } | null {
  const token = process.env.TMDB_ACCESS_TOKEN?.trim();
  const key = process.env.TMDB_API_KEY?.trim();
  const bearer =
    token && (token.startsWith("eyJ") || token.length > 60) ? token : undefined;
  const apiKey = key && key.length <= 60 ? key : undefined;
  if (bearer || apiKey) return { bearer, apiKey };
  // A single TMDB_ACCESS_TOKEN may also hold a v3 key, and vice versa.
  if (token) return { apiKey: token };
  if (key) return { bearer: key };
  return null;
}

export function isTmdbConfigured(): boolean {
  return readCredential() !== null;
}

async function request<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  language = DEFAULT_LANGUAGE
): Promise<T> {
  const credential = readCredential();
  if (!credential) {
    throw new TmdbError(
      "A chave do TMDB ainda não foi configurada.",
      "TMDB_NOT_CONFIGURED"
    );
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  query.set("language", language);
  if (credential.apiKey) query.set("api_key", credential.apiKey);

  const url = `${TMDB_BASE}${path}?${query.toString()}`;
  const cached = cache.get(url);
  if (cached && cached.expires > Date.now()) return cached.data as T;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: credential.bearer
        ? { Authorization: `Bearer ${credential.bearer}`, accept: "application/json" }
        : { accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new TmdbError(
      "Não foi possível falar com o TMDB agora. Tente novamente.",
      "TMDB_UNAVAILABLE"
    );
  }

  if (response.status === 401) {
    throw new TmdbError(
      "A chave do TMDB foi recusada. Confira a chave configurada.",
      "TMDB_NOT_CONFIGURED"
    );
  }
  if (response.status === 404) {
    throw new TmdbError("Título não encontrado no TMDB.", "TMDB_NOT_FOUND");
  }
  if (!response.ok) {
    throw new TmdbError(
      `O TMDB respondeu com erro ${response.status}. Tente novamente.`,
      "TMDB_UNAVAILABLE"
    );
  }

  const data = (await response.json()) as T;
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(url, { expires: Date.now() + CACHE_TTL_MS, data });
  return data;
}

/* ----------------------------- raw types ----------------------------- */

type RawGenre = { id: number; name: string };

type RawCredits = {
  cast?: Array<{ id: number; name: string; character?: string; order?: number }>;
  crew?: Array<{ id: number; name: string; job?: string }>;
};

type RawSearchResult = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  popularity?: number;
};

type RawDetails = {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  tagline?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
  genres?: RawGenre[];
  credits?: RawCredits;
  created_by?: Array<{ name: string }>;
  vote_average?: number;
  vote_count?: number;
  original_language?: string;
  homepage?: string;
  seasons?: Array<{
    id: number;
    season_number: number;
    name: string;
    overview?: string;
    air_date?: string | null;
    episode_count?: number;
    poster_path?: string | null;
  }>;
};

type RawSeason = {
  episodes?: Array<{
    id: number;
    season_number: number;
    episode_number: number;
    name?: string;
    overview?: string;
    air_date?: string | null;
    runtime?: number | null;
    still_path?: string | null;
  }>;
};

/* --------------------------- normalizers --------------------------- */

export type NormalizedTitle = {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  tagline: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  year: number | null;
  runtime: number | null;
  numberOfSeasons: number | null;
  numberOfEpisodes: number | null;
  seriesStatus: string | null;
  genres: string[];
  directors: string[];
  cast: string[];
  tmdbRating: string | null;
  tmdbVotes: number | null;
  originalLanguage: string | null;
  homepage: string | null;
};

function yearOf(date?: string | null): number | null {
  if (!date) return null;
  const year = Number(date.slice(0, 4));
  return Number.isFinite(year) && year > 0 ? year : null;
}

function toTitle(details: RawDetails, mediaType: MediaType): NormalizedTitle {
  const isMovie = mediaType === "movie";
  const releaseDate = isMovie ? details.release_date : details.first_air_date;
  const directors = isMovie
    ? (details.credits?.crew ?? [])
        .filter(person => person.job === "Director")
        .map(person => person.name)
    : (details.created_by ?? []).map(person => person.name);
  const cast = (details.credits?.cast ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
    .slice(0, 12)
    .map(person => person.name);

  return {
    tmdbId: details.id,
    mediaType,
    title: (isMovie ? details.title : details.name) ?? "Sem título",
    originalTitle: (isMovie ? details.original_title : details.original_name) ?? null,
    overview: details.overview || null,
    tagline: details.tagline || null,
    posterPath: details.poster_path ?? null,
    backdropPath: details.backdrop_path ?? null,
    releaseDate: releaseDate || null,
    year: yearOf(releaseDate),
    runtime: isMovie
      ? details.runtime ?? null
      : details.episode_run_time?.[0] ?? null,
    numberOfSeasons: isMovie ? null : details.number_of_seasons ?? null,
    numberOfEpisodes: isMovie ? null : details.number_of_episodes ?? null,
    seriesStatus: isMovie ? null : details.status ?? null,
    genres: (details.genres ?? []).map(genre => genre.name),
    directors,
    cast,
    tmdbRating:
      typeof details.vote_average === "number"
        ? details.vote_average.toFixed(1)
        : null,
    tmdbVotes: details.vote_count ?? null,
    originalLanguage: details.original_language ?? null,
    homepage: details.homepage || null,
  };
}

export type SearchHit = {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  year: number | null;
  tmdbRating: string | null;
};

function toHit(result: RawSearchResult, mediaType: MediaType): SearchHit {
  const releaseDate =
    mediaType === "movie" ? result.release_date : result.first_air_date;
  return {
    tmdbId: result.id,
    mediaType,
    title: (mediaType === "movie" ? result.title : result.name) ?? "Sem título",
    overview: result.overview || null,
    posterPath: result.poster_path ?? null,
    backdropPath: result.backdrop_path ?? null,
    releaseDate: releaseDate || null,
    year: yearOf(releaseDate),
    tmdbRating:
      typeof result.vote_average === "number" && result.vote_average > 0
        ? result.vote_average.toFixed(1)
        : null,
  };
}

/* ------------------------------ public ------------------------------ */

export async function searchTitles(
  query: string,
  page = 1,
  type: "multi" | "movie" | "tv" = "multi",
  language = DEFAULT_LANGUAGE
): Promise<{ hits: SearchHit[]; page: number; totalPages: number }> {
  const path = type === "multi" ? "/search/multi" : `/search/${type}`;
  const data = await request<{
    results?: RawSearchResult[];
    page?: number;
    total_pages?: number;
  }>(path, { query, page, include_adult: "false" }, language);

  const hits = (data.results ?? [])
    .filter(result => result.media_type !== "person")
    .map(result => {
      const mediaType: MediaType =
        type === "multi"
          ? result.media_type === "tv"
            ? "tv"
            : "movie"
          : (type as MediaType);
      return toHit(result, mediaType);
    })
    .filter(hit => hit.posterPath || hit.overview);

  return { hits, page: data.page ?? page, totalPages: Math.min(data.total_pages ?? 1, 500) };
}

export async function getTitleDetails(
  tmdbId: number,
  mediaType: MediaType
): Promise<NormalizedTitle> {
  const details = await request<RawDetails>(`/${mediaType}/${tmdbId}`, {
    append_to_response: "credits",
  });
  return toTitle(details, mediaType);
}

export type SeasonPayload = {
  seasonNumber: number;
  tmdbSeasonId: number;
  name: string;
  overview: string | null;
  airDate: string | null;
  posterPath: string | null;
  episodes: Array<{
    tmdbEpisodeId: number;
    seasonNumber: number;
    episodeNumber: number;
    name: string;
    overview: string | null;
    airDate: string | null;
    runtime: number | null;
    stillPath: string | null;
  }>;
};

export async function getSeason(
  tmdbId: number,
  seasonNumber: number,
  fallbackRuntime: number | null = null
): Promise<SeasonPayload> {
  const season = await request<RawSeason & { name?: string; overview?: string; air_date?: string | null; poster_path?: string | null; id?: number }>(
    `/tv/${tmdbId}/season/${seasonNumber}`
  );
  return {
    seasonNumber,
    tmdbSeasonId: season.id ?? 0,
    name: season.name ?? `Temporada ${seasonNumber}`,
    overview: season.overview || null,
    airDate: season.air_date ?? null,
    posterPath: season.poster_path ?? null,
    episodes: (season.episodes ?? [])
      .filter(episode => episode.episode_number > 0)
      .map(episode => ({
        tmdbEpisodeId: episode.id,
        seasonNumber: episode.season_number,
        episodeNumber: episode.episode_number,
        name: episode.name ?? `Episódio ${episode.episode_number}`,
        overview: episode.overview || null,
        airDate: episode.air_date ?? null,
        runtime: episode.runtime ?? fallbackRuntime,
        stillPath: episode.still_path ?? null,
      })),
  };
}

export async function getTrending(
  mediaType: "all" | "movie" | "tv" = "all",
  window: "day" | "week" = "week"
): Promise<SearchHit[]> {
  const data = await request<{ results?: RawSearchResult[] }>(
    `/trending/${mediaType}/${window}`
  );
  return (data.results ?? [])
    .filter(result => result.media_type !== "person")
    .map(result =>
      toHit(
        result,
        result.media_type === "tv" || mediaType === "tv" ? "tv" : "movie"
      )
    )
    .filter(hit => hit.posterPath);
}

export async function getPopular(mediaType: MediaType): Promise<SearchHit[]> {
  const data = await request<{ results?: RawSearchResult[] }>(`/${mediaType}/popular`);
  return (data.results ?? [])
    .map(result => toHit(result, mediaType))
    .filter(hit => hit.posterPath);
}

export async function getRecommendations(
  tmdbId: number,
  mediaType: MediaType
): Promise<SearchHit[]> {
  const data = await request<{ results?: RawSearchResult[] }>(
    `/${mediaType}/${tmdbId}/recommendations`
  );
  return (data.results ?? [])
    .slice(0, 18)
    .map(result => toHit(result, mediaType))
    .filter(hit => hit.posterPath);
}
