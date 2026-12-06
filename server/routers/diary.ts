import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.");

const entryInput = z.object({
  titleId: z.number().int().positive(),
  watchedAt: dateSchema,
  rating: z.number().int().min(1).max(10).nullable().optional(),
  review: z.string().max(8000).nullable().optional(),
  platform: z.string().max(120).nullable().optional(),
  isRewatch: z.boolean().optional(),
});

export const diaryRouter = router({
  list: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(1000).default(300) }).optional())
    .query(async ({ ctx, input }) => {
      const rows = await db.listDiary(ctx.user.id, input?.limit ?? 300);
      return rows;
    }),

  create: protectedProcedure.input(entryInput).mutation(async ({ ctx, input }) => {
    const title = await db.getTitleById(input.titleId);
    if (!title) throw new TRPCError({ code: "NOT_FOUND", message: "Título não encontrado." });

    const id = await db.createDiaryEntry(ctx.user.id, input);

    // A diary entry means the title was watched: keep the library consistent.
    const existing = await db.getLibraryItem(ctx.user.id, input.titleId);
    if (!existing) {
      await db.upsertLibraryItem(ctx.user.id, input.titleId, {
        status: "watched",
        rating: input.rating ?? null,
      });
    } else if (existing.status === "watchlist") {
      await db.upsertLibraryItem(ctx.user.id, input.titleId, { status: "watched" });
    }

    return { id };
  }),

  update: protectedProcedure
    .input(
      entryInput.partial().extend({ id: z.number().int().positive() })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, titleId: _titleId, ...patch } = input;
      const existing = await db.getDiaryEntry(ctx.user.id, id);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Registro não encontrado." });
      return db.updateDiaryEntry(ctx.user.id, id, patch);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await db.getDiaryEntry(ctx.user.id, input.id);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Registro não encontrado." });
      await db.deleteDiaryEntry(ctx.user.id, input.id);
      return { ok: true };
    }),
});
