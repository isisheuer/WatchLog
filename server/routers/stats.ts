import { z } from "zod";
import * as db from "../db";
import { computeStats } from "../stats";
import { protectedProcedure, router } from "../_core/trpc";

export const statsRouter = router({
  overview: protectedProcedure
    .input(z.object({ year: z.number().int().min(1900).max(2200).optional() }).optional())
    .query(async ({ ctx, input }) => {
      const year = input?.year ?? new Date().getFullYear();
      const library = await db.getLibraryRows(ctx.user.id);
      const diary = await db.listDiary(ctx.user.id, 5000);
      const progress = await db.listAllEpisodeProgress(ctx.user.id);
      const tvTitleIds = library
        .filter(row => row.title.mediaType === "tv")
        .map(row => row.title.id);
      const episodes = await db.getEpisodesForTitles(tvTitleIds);

      return computeStats({ library, diary, progress, episodes, year });
    }),
});
