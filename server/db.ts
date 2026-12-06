import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  Episode,
  InsertUser,
  LibraryItem,
  Season,
  Title,
  WatchEntry,
  episodeProgress,
  episodes,
  libraryItems,
  listItems,
  lists,
  seasons,
  titles,
  users,
  watchEntries,
} from "../drizzle/schema";
import { NormalizedTitle, SeasonPayload } from "./tmdb";
import { ENV } from "./_core/env";

// The managed database closes a connection after about 340 seconds without
// traffic, and TCP keep-alive does not prevent it. Keep this pool when changing
// the file: it closes idle connections first, so a request after a quiet period
// does not pick up a connection the server already dropped.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    // mysql2 closes idle connections only when maxIdle is below connectionLimit.
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

/** mysql2 devolve [ResultSetHeader, ...]; o insertId fica no primeiro item. */
function readInsertId(result: unknown): number {
  const first = Array.isArray(result) ? result[0] : result;
  return Number((first as { insertId?: number } | null)?.insertId ?? 0);
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db;
}

/* ------------------------------- users ------------------------------- */

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await requireDb();

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "displayName", "avatarUrl"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserProfile(
  userId: number,
  patch: {
    displayName?: string | null;
    avatarUrl?: string | null;
    bio?: string | null;
    isPublic?: boolean;
    theme?: string;
  }
) {
  const db = await requireDb();
  await db.update(users).set(patch).where(eq(users.id, userId));
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return row;
}

export async function deleteUserAccount(userId: number) {
  const db = await requireDb();
  const ownedLists = await db.select({ id: lists.id }).from(lists).where(eq(lists.userId, userId));
  const listIds = ownedLists.map(list => list.id);
  if (listIds.length > 0) {
    await db.delete(listItems).where(inArray(listItems.listId, listIds));
  }
  await db.delete(lists).where(eq(lists.userId, userId));
  await db.delete(episodeProgress).where(eq(episodeProgress.userId, userId));
  await db.delete(watchEntries).where(eq(watchEntries.userId, userId));
  await db.delete(libraryItems).where(eq(libraryItems.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
}

/* ------------------------------- titles ------------------------------ */

export async function getTitleById(titleId: number): Promise<Title | undefined> {
  const db = await requireDb();
  const [row] = await db.select().from(titles).where(eq(titles.id, titleId)).limit(1);
  return row;
}

export async function getTitleByTmdb(tmdbId: number, mediaType: "movie" | "tv") {
  const db = await requireDb();
  const [row] = await db
    .select()
    .from(titles)
    .where(and(eq(titles.tmdbId, tmdbId), eq(titles.mediaType, mediaType)))
    .limit(1);
  return row;
}

export async function saveTitle(normalized: NormalizedTitle): Promise<Title> {
  const db = await requireDb();
  const values = {
    tmdbId: normalized.tmdbId,
    mediaType: normalized.mediaType,
    title: normalized.title,
    originalTitle: normalized.originalTitle,
    overview: normalized.overview,
    tagline: normalized.tagline,
    posterPath: normalized.posterPath,
    backdropPath: normalized.backdropPath,
    releaseDate: normalized.releaseDate,
    year: normalized.year,
    runtime: normalized.runtime,
    numberOfSeasons: normalized.numberOfSeasons,
    numberOfEpisodes: normalized.numberOfEpisodes,
    seriesStatus: normalized.seriesStatus,
    genres: normalized.genres,
    directors: normalized.directors,
    cast: normalized.cast,
    tmdbRating: normalized.tmdbRating,
    tmdbVotes: normalized.tmdbVotes,
    originalLanguage: normalized.originalLanguage,
    homepage: normalized.homepage,
    metadataUpdatedAt: new Date(),
  };

  await db.insert(titles).values(values).onDuplicateKeyUpdate({ set: values });
  const row = await getTitleByTmdb(normalized.tmdbId, normalized.mediaType);
  if (!row) throw new Error("Falha ao salvar o título");
  return row;
}

export async function saveSeasons(titleId: number, payloads: SeasonPayload[]) {
  const db = await requireDb();
  for (const payload of payloads) {
    const seasonValues = {
      titleId,
      tmdbSeasonId: payload.tmdbSeasonId,
      seasonNumber: payload.seasonNumber,
      name: payload.name,
      overview: payload.overview,
      airDate: payload.airDate,
      episodeCount: payload.episodes.length,
      posterPath: payload.posterPath,
    };
    await db
      .insert(seasons)
      .values(seasonValues)
      .onDuplicateKeyUpdate({ set: seasonValues });

    const [seasonRow] = await db
      .select()
      .from(seasons)
      .where(and(eq(seasons.titleId, titleId), eq(seasons.seasonNumber, payload.seasonNumber)))
      .limit(1);
    if (!seasonRow) continue;

    for (const episode of payload.episodes) {
      const episodeValues = {
        titleId,
        seasonId: seasonRow.id,
        tmdbEpisodeId: episode.tmdbEpisodeId,
        seasonNumber: episode.seasonNumber,
        episodeNumber: episode.episodeNumber,
        name: episode.name,
        overview: episode.overview,
        airDate: episode.airDate,
        runtime: episode.runtime,
        stillPath: episode.stillPath,
      };
      await db
        .insert(episodes)
        .values(episodeValues)
        .onDuplicateKeyUpdate({ set: episodeValues });
    }
  }
}

export async function getSeasons(titleId: number): Promise<Season[]> {
  const db = await requireDb();
  return db
    .select()
    .from(seasons)
    .where(eq(seasons.titleId, titleId))
    .orderBy(asc(seasons.seasonNumber));
}

export async function getEpisodes(titleId: number): Promise<Episode[]> {
  const db = await requireDb();
  return db
    .select()
    .from(episodes)
    .where(eq(episodes.titleId, titleId))
    .orderBy(asc(episodes.seasonNumber), asc(episodes.episodeNumber));
}

export async function getEpisodesForTitles(titleIds: number[]): Promise<Episode[]> {
  if (titleIds.length === 0) return [];
  const db = await requireDb();
  return db
    .select()
    .from(episodes)
    .where(inArray(episodes.titleId, titleIds))
    .orderBy(asc(episodes.titleId), asc(episodes.seasonNumber), asc(episodes.episodeNumber));
}

/* ------------------------------ library ------------------------------ */

export async function getLibraryItem(userId: number, titleId: number) {
  const db = await requireDb();
  const [row] = await db
    .select()
    .from(libraryItems)
    .where(and(eq(libraryItems.userId, userId), eq(libraryItems.titleId, titleId)))
    .limit(1);
  return row;
}

export async function upsertLibraryItem(
  userId: number,
  titleId: number,
  patch: Partial<Pick<LibraryItem, "status" | "isFavorite" | "rating" | "review">>
) {
  const db = await requireDb();
  const existing = await getLibraryItem(userId, titleId);
  if (existing) {
    const update: Record<string, unknown> = { ...patch };
    if (patch.rating === null) update.rating = null;
    if (patch.review === null) update.review = null;
    await db
      .update(libraryItems)
      .set(update)
      .where(and(eq(libraryItems.userId, userId), eq(libraryItems.titleId, titleId)));
  } else {
    await db.insert(libraryItems).values({
      userId,
      titleId,
      status: patch.status ?? "watchlist",
      isFavorite: patch.isFavorite ?? false,
      rating: patch.rating ?? null,
      review: patch.review ?? null,
    });
  }
  return getLibraryItem(userId, titleId);
}

export async function removeLibraryItem(userId: number, titleId: number) {
  const db = await requireDb();
  await db
    .delete(libraryItems)
    .where(and(eq(libraryItems.userId, userId), eq(libraryItems.titleId, titleId)));
}

export type LibraryRow = { item: LibraryItem; title: Title };

export async function getLibraryRows(userId: number): Promise<LibraryRow[]> {
  const db = await requireDb();
  return db
    .select({ item: libraryItems, title: titles })
    .from(libraryItems)
    .innerJoin(titles, eq(libraryItems.titleId, titles.id))
    .where(eq(libraryItems.userId, userId))
    .orderBy(desc(libraryItems.updatedAt));
}

export async function getLibraryRow(userId: number, titleId: number) {
  const db = await requireDb();
  const [row] = await db
    .select({ item: libraryItems, title: titles })
    .from(libraryItems)
    .innerJoin(titles, eq(libraryItems.titleId, titles.id))
    .where(and(eq(libraryItems.userId, userId), eq(libraryItems.titleId, titleId)))
    .limit(1);
  return row;
}

/* ------------------------------- diary ------------------------------- */

export type DiaryRow = { entry: WatchEntry; title: Title };

export async function listDiary(userId: number, limit = 300): Promise<DiaryRow[]> {
  const db = await requireDb();
  return db
    .select({ entry: watchEntries, title: titles })
    .from(watchEntries)
    .innerJoin(titles, eq(watchEntries.titleId, titles.id))
    .where(eq(watchEntries.userId, userId))
    .orderBy(desc(watchEntries.watchedAt), desc(watchEntries.id))
    .limit(limit);
}

export async function getDiaryEntry(userId: number, id: number) {
  const db = await requireDb();
  const [row] = await db
    .select()
    .from(watchEntries)
    .where(and(eq(watchEntries.userId, userId), eq(watchEntries.id, id)))
    .limit(1);
  return row;
}

export async function createDiaryEntry(
  userId: number,
  input: {
    titleId: number;
    watchedAt: string;
    rating?: number | null;
    review?: string | null;
    platform?: string | null;
    isRewatch?: boolean;
  }
) {
  const db = await requireDb();
  const result = await db.insert(watchEntries).values({
    userId,
    titleId: input.titleId,
    watchedAt: input.watchedAt,
    rating: input.rating ?? null,
    review: input.review ?? null,
    platform: input.platform ?? null,
    isRewatch: input.isRewatch ?? false,
  });
  return readInsertId(result);
}

export async function updateDiaryEntry(
  userId: number,
  id: number,
  input: {
    watchedAt?: string;
    rating?: number | null;
    review?: string | null;
    platform?: string | null;
    isRewatch?: boolean;
  }
) {
  const db = await requireDb();
  await db
    .update(watchEntries)
    .set(input)
    .where(and(eq(watchEntries.userId, userId), eq(watchEntries.id, id)));
  return getDiaryEntry(userId, id);
}

export async function deleteDiaryEntry(userId: number, id: number) {
  const db = await requireDb();
  await db
    .delete(watchEntries)
    .where(and(eq(watchEntries.userId, userId), eq(watchEntries.id, id)));
}

/* ------------------------------ episodes ----------------------------- */

export type ProgressRow = { episodeId: number; watchedAt: string | null };

export async function listEpisodeProgress(userId: number, titleId: number): Promise<ProgressRow[]> {
  const db = await requireDb();
  const rows = await db
    .select({
      episodeId: episodeProgress.episodeId,
      watchedAt: episodeProgress.watchedAt,
    })
    .from(episodeProgress)
    .where(
      and(
        eq(episodeProgress.userId, userId),
        eq(episodeProgress.titleId, titleId),
        eq(episodeProgress.watched, true)
      )
    );
  return rows;
}

export async function listAllEpisodeProgress(userId: number) {
  const db = await requireDb();
  return db
    .select({
      episodeId: episodeProgress.episodeId,
      titleId: episodeProgress.titleId,
      watchedAt: episodeProgress.watchedAt,
    })
    .from(episodeProgress)
    .where(and(eq(episodeProgress.userId, userId), eq(episodeProgress.watched, true)));
}

export async function setEpisodeProgress(
  userId: number,
  titleId: number,
  episodeId: number,
  watched: boolean,
  watchedAt: string | null
) {
  const db = await requireDb();
  if (!watched) {
    await db
      .delete(episodeProgress)
      .where(and(eq(episodeProgress.userId, userId), eq(episodeProgress.episodeId, episodeId)));
    return;
  }
  const values = { userId, titleId, episodeId, watched: true, watchedAt };
  await db.insert(episodeProgress).values(values).onDuplicateKeyUpdate({
    set: { watched: true, watchedAt },
  });
}

export async function setManyEpisodeProgress(
  userId: number,
  titleId: number,
  episodeIds: number[],
  watched: boolean,
  watchedAt: string | null
) {
  const db = await requireDb();
  if (episodeIds.length === 0) return;
  if (!watched) {
    await db
      .delete(episodeProgress)
      .where(
        and(
          eq(episodeProgress.userId, userId),
          inArray(episodeProgress.episodeId, episodeIds)
        )
      );
    return;
  }
  const rows = episodeIds.map(episodeId => ({
    userId,
    titleId,
    episodeId,
    watched: true,
    watchedAt,
  }));
  await db.insert(episodeProgress).values(rows).onDuplicateKeyUpdate({
    set: { watched: true, watchedAt },
  });
}

/* -------------------------------- lists ------------------------------ */

export async function listLists(userId: number) {
  const db = await requireDb();
  const rows = await db
    .select({
      list: lists,
      itemCount: sql<number>`count(${listItems.id})`,
    })
    .from(lists)
    .leftJoin(listItems, eq(listItems.listId, lists.id))
    .where(eq(lists.userId, userId))
    .groupBy(lists.id)
    .orderBy(desc(lists.updatedAt));
  return rows.map(row => ({ ...row.list, itemCount: Number(row.itemCount) }));
}

/** Listas do usuário com até três pôsteres de capa, em duas consultas no total. */
export async function listListsWithPreviews(userId: number) {
  const rows = await listLists(userId);
  if (rows.length === 0) return [];

  const db = await requireDb();
  const items = await db
    .select({
      listId: listItems.listId,
      posterPath: titles.posterPath,
      position: listItems.position,
      addedAt: listItems.addedAt,
    })
    .from(listItems)
    .innerJoin(titles, eq(listItems.titleId, titles.id))
    .where(
      inArray(
        listItems.listId,
        rows.map(row => row.id)
      )
    )
    .orderBy(asc(listItems.position), desc(listItems.addedAt));

  const previews = new Map<number, string[]>();
  for (const item of items) {
    const bucket = previews.get(item.listId) ?? [];
    if (bucket.length < 3 && item.posterPath) bucket.push(item.posterPath);
    previews.set(item.listId, bucket);
  }

  return rows.map(row => ({ ...row, posters: previews.get(row.id) ?? [] }));
}

export async function getList(listId: number) {
  const db = await requireDb();
  const [row] = await db.select().from(lists).where(eq(lists.id, listId)).limit(1);
  return row;
}

export async function getListItems(listId: number) {
  const db = await requireDb();
  return db
    .select({ item: listItems, title: titles })
    .from(listItems)
    .innerJoin(titles, eq(listItems.titleId, titles.id))
    .where(eq(listItems.listId, listId))
    .orderBy(asc(listItems.position), desc(listItems.addedAt));
}

export async function createList(
  userId: number,
  input: { name: string; description?: string | null; isPublic?: boolean }
) {
  const db = await requireDb();
  const result = await db.insert(lists).values({
    userId,
    name: input.name,
    description: input.description ?? null,
    isPublic: input.isPublic ?? false,
  });
  return getList(readInsertId(result));
}

export async function updateList(
  listId: number,
  patch: { name?: string; description?: string | null; isPublic?: boolean }
) {
  const db = await requireDb();
  await db.update(lists).set(patch).where(eq(lists.id, listId));
  return getList(listId);
}

export async function deleteList(listId: number) {
  const db = await requireDb();
  await db.delete(listItems).where(eq(listItems.listId, listId));
  await db.delete(lists).where(eq(lists.id, listId));
}

export async function addListItem(listId: number, titleId: number) {
  const db = await requireDb();
  const [maxRow] = await db
    .select({ value: sql<number>`coalesce(max(${listItems.position}), 0)` })
    .from(listItems)
    .where(eq(listItems.listId, listId));
  const position = Number(maxRow?.value ?? 0) + 1;
  await db.insert(listItems).values({ listId, titleId, position }).onDuplicateKeyUpdate({
    set: { position },
  });
}

export async function removeListItem(listId: number, titleId: number) {
  const db = await requireDb();
  await db
    .delete(listItems)
    .where(and(eq(listItems.listId, listId), eq(listItems.titleId, titleId)));
}
