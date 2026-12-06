import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import * as db from "../db";
import { getSessionCookieOptions } from "../_core/cookies";
import { protectedProcedure, router } from "../_core/trpc";

export const profileRouter = router({
  overview: protectedProcedure.query(async ({ ctx }) => {
    const library = await db.getLibraryRows(ctx.user.id);
    const diary = await db.listDiary(ctx.user.id, 5000);
    const lists = await db.listLists(ctx.user.id);
    const progress = await db.listAllEpisodeProgress(ctx.user.id);

    return {
      user: ctx.user,
      counts: {
        titles: library.length,
        movies: library.filter(row => row.title.mediaType === "movie").length,
        series: library.filter(row => row.title.mediaType === "tv").length,
        watched: library.filter(row => row.item.status === "watched").length,
        episodes: progress.length,
        entries: diary.length,
        favorites: library.filter(row => row.item.isFavorite).length,
        lists: lists.length,
      },
    };
  }),

  update: protectedProcedure
    .input(
      z.object({
        displayName: z.string().trim().max(80).nullable().optional(),
        avatarUrl: z.string().trim().max(1024).nullable().optional(),
        bio: z.string().max(600).nullable().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(({ ctx, input }) => db.updateUserProfile(ctx.user.id, input)),

  setTheme: protectedProcedure
    .input(z.object({ theme: z.enum(["light", "dark", "system"]) }))
    .mutation(({ ctx, input }) => db.updateUserProfile(ctx.user.id, { theme: input.theme })),

  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    await db.deleteUserAccount(ctx.user.id);
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { ok: true };
  }),
});
