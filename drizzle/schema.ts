import {
  boolean,
  date,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  displayName: varchar("displayName", { length: 80 }),
  avatarUrl: varchar("avatarUrl", { length: 1024 }),
  bio: text("bio"),
  isPublic: boolean("isPublic").default(false).notNull(),
  theme: varchar("theme", { length: 16 }).default("system").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Cached TMDB metadata. Personal data never lives here. */
export const titles = mysqlTable(
  "titles",
  {
    id: int("id").autoincrement().primaryKey(),
    tmdbId: int("tmdbId").notNull(),
    mediaType: mysqlEnum("mediaType", ["movie", "tv"]).notNull(),
    title: varchar("title", { length: 512 }).notNull(),
    originalTitle: varchar("originalTitle", { length: 512 }),
    overview: text("overview"),
    tagline: varchar("tagline", { length: 512 }),
    posterPath: varchar("posterPath", { length: 512 }),
    backdropPath: varchar("backdropPath", { length: 512 }),
    releaseDate: varchar("releaseDate", { length: 32 }),
    year: int("year"),
    runtime: int("runtime"),
    numberOfSeasons: int("numberOfSeasons"),
    numberOfEpisodes: int("numberOfEpisodes"),
    seriesStatus: varchar("seriesStatus", { length: 64 }),
    genres: json("genres").$type<string[]>(),
    directors: json("directors").$type<string[]>(),
    cast: json("cast").$type<string[]>(),
    tmdbRating: varchar("tmdbRating", { length: 16 }),
    tmdbVotes: int("tmdbVotes"),
    originalLanguage: varchar("originalLanguage", { length: 16 }),
    homepage: varchar("homepage", { length: 512 }),
    metadataUpdatedAt: timestamp("metadataUpdatedAt").defaultNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("titles_tmdb_unique").on(table.tmdbId, table.mediaType)]
);

export type Title = typeof titles.$inferSelect;

export const seasons = mysqlTable(
  "seasons",
  {
    id: int("id").autoincrement().primaryKey(),
    titleId: int("titleId").notNull(),
    tmdbSeasonId: int("tmdbSeasonId").notNull(),
    seasonNumber: int("seasonNumber").notNull(),
    name: varchar("name", { length: 512 }),
    overview: text("overview"),
    airDate: varchar("airDate", { length: 32 }),
    episodeCount: int("episodeCount").default(0).notNull(),
    posterPath: varchar("posterPath", { length: 512 }),
  },
  table => [
    uniqueIndex("seasons_title_number_unique").on(table.titleId, table.seasonNumber),
    index("seasons_title_idx").on(table.titleId),
  ]
);

export type Season = typeof seasons.$inferSelect;

export const episodes = mysqlTable(
  "episodes",
  {
    id: int("id").autoincrement().primaryKey(),
    titleId: int("titleId").notNull(),
    seasonId: int("seasonId").notNull(),
    tmdbEpisodeId: int("tmdbEpisodeId").notNull(),
    seasonNumber: int("seasonNumber").notNull(),
    episodeNumber: int("episodeNumber").notNull(),
    name: varchar("name", { length: 512 }),
    overview: text("overview"),
    airDate: varchar("airDate", { length: 32 }),
    runtime: int("runtime"),
    stillPath: varchar("stillPath", { length: 512 }),
  },
  table => [
    uniqueIndex("episodes_title_season_number_unique").on(
      table.titleId,
      table.seasonNumber,
      table.episodeNumber
    ),
    index("episodes_title_idx").on(table.titleId),
  ]
);

export type Episode = typeof episodes.$inferSelect;

export const libraryItems = mysqlTable(
  "libraryItems",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    titleId: int("titleId").notNull(),
    status: mysqlEnum("status", ["watched", "watchlist", "watching", "dropped"])
      .notNull()
      .default("watchlist"),
    isFavorite: boolean("isFavorite").default(false).notNull(),
    rating: int("rating"),
    review: text("review"),
    addedAt: timestamp("addedAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("library_user_title_unique").on(table.userId, table.titleId),
    index("library_user_status_idx").on(table.userId, table.status),
  ]
);

export type LibraryItem = typeof libraryItems.$inferSelect;

export const watchEntries = mysqlTable(
  "watchEntries",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    titleId: int("titleId").notNull(),
    watchedAt: date("watchedAt", { mode: "string" }).notNull(),
    rating: int("rating"),
    review: text("review"),
    platform: varchar("platform", { length: 120 }),
    isRewatch: boolean("isRewatch").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("entries_user_date_idx").on(table.userId, table.watchedAt),
    index("entries_title_idx").on(table.userId, table.titleId),
  ]
);

export type WatchEntry = typeof watchEntries.$inferSelect;

export const episodeProgress = mysqlTable(
  "episodeProgress",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    titleId: int("titleId").notNull(),
    episodeId: int("episodeId").notNull(),
    watched: boolean("watched").default(true).notNull(),
    watchedAt: date("watchedAt", { mode: "string" }),
  },
  table => [
    uniqueIndex("progress_user_episode_unique").on(table.userId, table.episodeId),
    index("progress_user_title_idx").on(table.userId, table.titleId),
  ]
);

export type EpisodeProgress = typeof episodeProgress.$inferSelect;

export const lists = mysqlTable(
  "lists",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    isPublic: boolean("isPublic").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("lists_user_idx").on(table.userId)]
);

export type List = typeof lists.$inferSelect;

export const listItems = mysqlTable(
  "listItems",
  {
    id: int("id").autoincrement().primaryKey(),
    listId: int("listId").notNull(),
    titleId: int("titleId").notNull(),
    position: int("position").default(0).notNull(),
    addedAt: timestamp("addedAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("list_items_unique").on(table.listId, table.titleId),
    index("list_items_list_idx").on(table.listId),
  ]
);

export type ListItem = typeof listItems.$inferSelect;
