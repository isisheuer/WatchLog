import * as db from "../db";
import { summarizeProgress } from "../progress";
import { getRecommendations, isTmdbConfigured } from "../tmdb";
import { protectedProcedure, router } from "../_core/trpc";

export const homeRouter = router({
  overview: protectedProcedure.query(async ({ ctx }) => {
    const [library, diary, progress] = await Promise.all([
      db.getLibraryRows(ctx.user.id),
      db.listDiary(ctx.user.id, 40),
      db.listAllEpisodeProgress(ctx.user.id),
    ]);

    const progressByTitle = new Map<number, typeof progress>();
    for (const row of progress) {
      const bucket = progressByTitle.get(row.titleId) ?? [];
      bucket.push(row);
      progressByTitle.set(row.titleId, bucket);
    }

    const watchingRows = library.filter(row => row.item.status === "watching").slice(0, 10);
    const continueWatching = await Promise.all(
      watchingRows.map(async row => {
        const episodes = await db.getEpisodes(row.title.id);
        const summary = summarizeProgress(
          episodes,
          (progressByTitle.get(row.title.id) ?? []).map(item => ({
            episodeId: item.episodeId,
            watchedAt: item.watchedAt,
          }))
        );
        return { ...row, summary };
      })
    );

    const watchlist = library
      .filter(row => row.item.status === "watchlist")
      .sort(
        (a, b) => new Date(b.item.addedAt).getTime() - new Date(a.item.addedAt).getTime()
      )
      .slice(0, 12);

    const recentlyWatched = library
      .filter(row => row.item.status === "watched")
      .sort(
        (a, b) => new Date(b.item.updatedAt).getTime() - new Date(a.item.updatedAt).getTime()
      )
      .slice(0, 12);

    const counts = {
      titles: library.length,
      watched: library.filter(row => row.item.status === "watched").length,
      watching: library.filter(row => row.item.status === "watching").length,
      watchlist: library.filter(row => row.item.status === "watchlist").length,
      favorites: library.filter(row => row.item.isFavorite).length,
      episodes: progress.length,
      entries: diary.length,
    };

    const anchor = library
      .filter(row => (row.item.rating ?? 0) >= 8)
      .sort(
        (a, b) => new Date(b.item.updatedAt).getTime() - new Date(a.item.updatedAt).getTime()
      )[0];

    let recommendations: Awaited<ReturnType<typeof getRecommendations>> = [];
    if (anchor && isTmdbConfigured()) {
      try {
        recommendations = await getRecommendations(
          anchor.title.tmdbId,
          anchor.title.mediaType
        );
      } catch {
        recommendations = [];
      }
    }

    return {
      counts,
      continueWatching,
      watchlist,
      recentlyWatched,
      recentEntries: diary.slice(0, 6),
      recommendations,
      recommendationAnchor: anchor?.title ?? null,
    };
  }),
});
