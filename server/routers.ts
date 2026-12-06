import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { GOOGLE_COOKIE_NAME, GOOGLE_OPEN_ID_PREFIX, ONE_YEAR_MS } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { getGoogleClientId, verifyGoogleIdToken } from "./google";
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

    /** Client ID público usado pelo botão do Google na tela de entrada. */
    googleConfig: publicProcedure.query(() => ({ clientId: getGoogleClientId() })),

    /** Troca o ID token do Google por uma sessão do WatchLog. */
    googleLogin: publicProcedure
      .input(z.object({ idToken: z.string().min(20) }))
      .mutation(async ({ ctx, input }) => {
        let identity;
        try {
          identity = await verifyGoogleIdToken(input.idToken);
        } catch (error) {
          console.warn(
            "[Google] Falha ao validar o token:",
            error instanceof Error ? error.message : error
          );
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Não foi possível validar sua conta Google. Tente entrar novamente.",
          });
        }
        const openId = `${GOOGLE_OPEN_ID_PREFIX}${identity.sub}`;

        await db.upsertUser({
          openId,
          name: identity.name,
          email: identity.email,
          loginMethod: "google",
          lastSignedIn: new Date(),
        });

        const user = await db.getUserByOpenId(openId);
        if (!user) throw new Error("Não foi possível criar sua conta.");
        if (!user.avatarUrl && identity.picture) {
          await db.updateUserProfile(user.id, { avatarUrl: identity.picture });
        }

        const sessionToken = await sdk.createSessionToken(openId, {
          name: identity.name ?? "",
          expiresInMs: ONE_YEAR_MS,
        });
        ctx.res.cookie(GOOGLE_COOKIE_NAME, sessionToken, {
          ...getSessionCookieOptions(ctx.req),
          maxAge: ONE_YEAR_MS,
        });

        return { ok: true } as const;
      }),

    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      ctx.res.clearCookie(GOOGLE_COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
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
