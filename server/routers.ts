import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { catalogRouter } from "./routers/catalog";
import { diaryRouter } from "./routers/diary";
import { episodesRouter } from "./routers/episodes";
import { homeRouter } from "./routers/home";
import { libraryRouter } from "./routers/library";
import { listsRouter } from "./routers/lists";
import { profileRouter } from "./routers/profile";
import { statsRouter } from "./routers/stats";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  catalog: catalogRouter,
  library: libraryRouter,
  diary: diaryRouter,
  episodes: episodesRouter,
  lists: listsRouter,
  stats: statsRouter,
  profile: profileRouter,
  home: homeRouter,
});

export type AppRouter = typeof appRouter;
