import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ensureSeasons, ensureTitle } from "../catalog";
import * as db from "../db";
import { summarizeProgress } from "../progress";
import {
  getPopular,
  getRecommendations,
  getTrending,
  isTmdbConfigured,
  searchTitles,
} from "../tmdb";
import { protectedProcedure, router } from "../_core/trpc";

function toTrpcError(error: unknown): never {
  const message =
    error instanceof Error ? error.message : "Falha ao consultar o catálogo.";
  const code = (error as { code?: string })?.code;
  throw new TRPCError({
    code: code === "TMDB_NOT_FOUND" ? "NOT_FOUND" : "BAD_REQUEST",
    message,
  });
}

const mediaType = z.enum(["movie", "tv"]);

export const catalogRouter = router({
  status: protectedProcedure.query(() => ({ configured: isTmdbConfigured() })),

  search: protectedProcedure
    .input(
      z.object({
        query: z.string().trim().min(1).max(160),
        page: z.number().int().min(1).max(50).optional(),
        type: z.enum(["multi", "movie", "tv"]).optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        return await searchTitles(input.query, input.page ?? 1, input.type ?? "multi");
      } catch (error) {
        toTrpcError(error);
      }
    }),

  trending: protectedProcedure
    .input(
      z
        .object({
          mediaType: z.enum(["all", "movie", "tv"]).default("all"),
          window: z.enum(["day", "week"]).default("week"),
        })
        .optional()
    )
    .query(async ({ input }) => {
      try {
        const items = await getTrending(
          input?.mediaType ?? "all",
          input?.window ?? "week"
        );
        return { items, error: null as string | null };
      } catch (error) {
        return {
          items: [],
          error: error instanceof Error ? error.message : "Catálogo indisponível.",
        };
      }
    }),

  popular: protectedProcedure
    .input(z.object({ mediaType }))
    .query(async ({ input }) => {
      try {
        return { items: await getPopular(input.mediaType), error: null as string | null };
      } catch (error) {
        return {
          items: [],
          error: error instanceof Error ? error.message : "Catálogo indisponível.",
        };
      }
    }),

  details: protectedProcedure
    .input(z.object({ tmdbId: z.number().int().positive(), mediaType }))
    .query(async ({ ctx, input }) => {
      let title;
      try {
        title = await ensureTitle(input.tmdbId, input.mediaType);
      } catch (error) {
        toTrpcError(error);
      }

      const item = await db.getLibraryItem(ctx.user.id, title.id);
      const progressRows =
        title.mediaType === "tv" ? await db.listEpisodeProgress(ctx.user.id, title.id) : [];
      const cachedEpisodes =
        title.mediaType === "tv" ? await db.getEpisodes(title.id) : [];

      let recommendations: Awaited<ReturnType<typeof getRecommendations>> = [];
      if (isTmdbConfigured()) {
        try {
          recommendations = await getRecommendations(title.tmdbId, title.mediaType);
        } catch {
          recommendations = [];
        }
      }

      return {
        title,
        libraryItem: item ?? null,
        progress: summarizeProgress(cachedEpisodes, progressRows),
        recommendations,
      };
    }),

  seasons: protectedProcedure
    .input(z.object({ titleId: z.number().int().positive(), refresh: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const title = await db.getTitleById(input.titleId);
      if (!title) throw new TRPCError({ code: "NOT_FOUND", message: "Título não encontrado." });
      if (title.mediaType !== "tv") {
        return { seasons: [], episodes: [], progress: [], fetched: false };
      }
      try {
        const result = await ensureSeasons(title, { refresh: input.refresh });
        const progress = await db.listEpisodeProgress(ctx.user.id, title.id);
        return { ...result, progress };
      } catch (error) {
        toTrpcError(error);
      }
    }),
});
