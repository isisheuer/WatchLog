import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const statusSchema = z.enum(["watched", "watchlist", "watching", "dropped"]);

const listInput = z.object({
  type: z.enum(["all", "movie", "tv"]).default("all"),
  status: z.enum(["all", "watched", "watchlist", "watching", "dropped"]).default("all"),
  genre: z.string().optional(),
  yearFrom: z.number().int().optional(),
  yearTo: z.number().int().optional(),
  minRating: z.number().min(0).max(5).optional(),
  favoritesOnly: z.boolean().optional(),
  sort: z.enum(["recent", "release", "alpha", "rating", "mostWatched"]).default("recent"),
  q: z.string().trim().optional(),
});

export const libraryRouter = router({
  list: protectedProcedure.input(listInput.optional()).query(async ({ ctx, input }) => {
    const filters = input ?? listInput.parse({});
    const [rows, diary, progress, episodes] = await Promise.all([
      db.getLibraryRows(ctx.user.id),
      db.listDiary(ctx.user.id, 5000),
      db.listAllEpisodeProgress(ctx.user.id),
      db.getEpisodesForTitles(
        // Séries do usuário; o filtro por título acontece depois.
        await db
          .getLibraryRows(ctx.user.id)
          .then(all =>
            all.filter(row => row.title.mediaType === "tv").map(row => row.title.id)
          )
      ),
    ]);

    const progressByTitle: Record<number, { watched: number; total: number }> = {};
    for (const episode of episodes) {
      const bucket = progressByTitle[episode.titleId] ?? { watched: 0, total: 0 };
      bucket.total += 1;
      progressByTitle[episode.titleId] = bucket;
    }
    for (const row of progress) {
      const bucket = progressByTitle[row.titleId];
      if (bucket) bucket.watched += 1;
    }

    const watchCount = new Map<number, number>();
    for (const row of diary) {
      watchCount.set(row.entry.titleId, (watchCount.get(row.entry.titleId) ?? 0) + 1);
    }

    const counts = {
      all: rows.length,
      watched: rows.filter(row => row.item.status === "watched").length,
      watchlist: rows.filter(row => row.item.status === "watchlist").length,
      watching: rows.filter(row => row.item.status === "watching").length,
      dropped: rows.filter(row => row.item.status === "dropped").length,
      favorites: rows.filter(row => row.item.isFavorite).length,
    };

    const genreSet = new Set<string>();
    for (const row of rows) for (const genre of row.title.genres ?? []) genreSet.add(genre);

    const query = filters.q?.toLocaleLowerCase("pt-BR");

    let items = rows.filter(row => {
      if (filters.type !== "all" && row.title.mediaType !== filters.type) return false;
      if (filters.status !== "all" && row.item.status !== filters.status) return false;
      if (filters.favoritesOnly && !row.item.isFavorite) return false;
      if (filters.genre && !(row.title.genres ?? []).includes(filters.genre)) return false;
      if (filters.yearFrom && (row.title.year ?? 0) < filters.yearFrom) return false;
      if (filters.yearTo && (row.title.year ?? 0) > filters.yearTo) return false;
      if (filters.minRating && (row.item.rating ?? 0) / 2 < filters.minRating) return false;
      if (query) {
        const haystack = `${row.title.title} ${row.title.originalTitle ?? ""}`.toLocaleLowerCase(
          "pt-BR"
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    items = items.sort((a, b) => {
      switch (filters.sort) {
        case "release":
          return (b.title.year ?? 0) - (a.title.year ?? 0);
        case "alpha":
          return a.title.title.localeCompare(b.title.title, "pt-BR");
        case "rating":
          return (b.item.rating ?? -1) - (a.item.rating ?? -1);
        case "mostWatched":
          return (watchCount.get(b.title.id) ?? 0) - (watchCount.get(a.title.id) ?? 0);
        default:
          return new Date(b.item.updatedAt).getTime() - new Date(a.item.updatedAt).getTime();
      }
    });

    return {
      items,
      counts,
      genres: Array.from(genreSet).sort((a, b) => a.localeCompare(b, "pt-BR")),
      watchCounts: Object.fromEntries(watchCount),
      progressByTitle,
    };
  }),

  get: protectedProcedure
    .input(z.object({ titleId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const row = await db.getLibraryRow(ctx.user.id, input.titleId);
      return row ?? null;
    }),

  upsert: protectedProcedure
    .input(
      z.object({
        titleId: z.number().int().positive(),
        status: statusSchema.optional(),
        isFavorite: z.boolean().optional(),
        rating: z.number().int().min(1).max(10).nullable().optional(),
        review: z.string().max(8000).nullable().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const title = await db.getTitleById(input.titleId);
      if (!title) throw new TRPCError({ code: "NOT_FOUND", message: "Título não encontrado." });
      const { titleId, ...patch } = input;
      return db.upsertLibraryItem(ctx.user.id, titleId, patch);
    }),

  remove: protectedProcedure
    .input(z.object({ titleId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      await db.removeLibraryItem(ctx.user.id, input.titleId);
      return { ok: true };
    }),
});
