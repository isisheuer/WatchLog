import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "../db";
import { summarizeProgress } from "../progress";
import { protectedProcedure, router } from "../_core/trpc";

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Keep the library status in sync with the episodes that are actually marked. */
async function syncSeriesStatus(userId: number, titleId: number) {
  const [episodes, progress] = await Promise.all([
    db.getEpisodes(titleId),
    db.listEpisodeProgress(userId, titleId),
  ]);
  const summary = summarizeProgress(episodes, progress);
  const item = await db.getLibraryItem(userId, titleId);

  if (!item) {
    if (summary.watchedCount === 0) return;
    await db.upsertLibraryItem(userId, titleId, {
      status: summary.completed ? "watched" : "watching",
    });
    return;
  }

  if (item.status === "watchlist" && summary.watchedCount > 0) {
    await db.upsertLibraryItem(userId, titleId, { status: "watching" });
    return;
  }

  if (item.status === "watching" && summary.completed) {
    await db.upsertLibraryItem(userId, titleId, { status: "watched" });
  }
}

export const episodesRouter = router({
  progress: protectedProcedure
    .input(z.object({ titleId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const [episodes, progress] = await Promise.all([
        db.getEpisodes(input.titleId),
        db.listEpisodeProgress(ctx.user.id, input.titleId),
      ]);
      return { progress, summary: summarizeProgress(episodes, progress) };
    }),

  set: protectedProcedure
    .input(
      z.object({
        titleId: z.number().int().positive(),
        episodeId: z.number().int().positive(),
        watched: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const allEpisodes = await db.getEpisodes(input.titleId);
      const episode = allEpisodes.find(row => row.id === input.episodeId);
      if (!episode) throw new TRPCError({ code: "NOT_FOUND", message: "Episódio não encontrado." });

      await db.setEpisodeProgress(
        ctx.user.id,
        input.titleId,
        input.episodeId,
        input.watched,
        input.watched ? todayIso() : null
      );
      await syncSeriesStatus(ctx.user.id, input.titleId);
      return { ok: true };
    }),

  setSeason: protectedProcedure
    .input(
      z.object({
        titleId: z.number().int().positive(),
        seasonNumber: z.number().int().min(0),
        watched: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const episodes = await db.getEpisodes(input.titleId);
      const seasonEpisodes = episodes.filter(
        episode => episode.seasonNumber === input.seasonNumber
      );
      if (seasonEpisodes.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Temporada sem episódios." });
      }
      await db.setManyEpisodeProgress(
        ctx.user.id,
        input.titleId,
        seasonEpisodes.map(episode => episode.id),
        input.watched,
        input.watched ? todayIso() : null
      );
      await syncSeriesStatus(ctx.user.id, input.titleId);
      return { ok: true, episodes: seasonEpisodes.length };
    }),

  setAll: protectedProcedure
    .input(
      z.object({
        titleId: z.number().int().positive(),
        watched: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const episodes = await db.getEpisodes(input.titleId);
      await db.setManyEpisodeProgress(
        ctx.user.id,
        input.titleId,
        episodes.map(episode => episode.id),
        input.watched,
        input.watched ? todayIso() : null
      );
      await syncSeriesStatus(ctx.user.id, input.titleId);
      return { ok: true, episodes: episodes.length };
    }),
});
