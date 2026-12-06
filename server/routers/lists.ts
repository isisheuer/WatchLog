import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "../db";
import { protectedProcedure, router } from "../_core/trpc";

async function requireOwnedList(userId: number, listId: number) {
  const list = await db.getList(listId);
  if (!list || list.userId !== userId) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Lista não encontrada." });
  }
  return list;
}

export const listsRouter = router({
  list: protectedProcedure.query(({ ctx }) => db.listLists(ctx.user.id)),

  /** Listas com pôsteres de capa — usado pela biblioteca. */
  overview: protectedProcedure.query(({ ctx }) => db.listListsWithPreviews(ctx.user.id)),

  detail: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const list = await db.getList(input.id);
      if (!list) throw new TRPCError({ code: "NOT_FOUND", message: "Lista não encontrada." });
      if (list.userId !== ctx.user.id && !list.isPublic) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Esta lista é privada." });
      }
      const items = await db.getListItems(list.id);
      return { list, items, isOwner: list.userId === ctx.user.id };
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1, "Dê um nome à lista.").max(120),
        description: z.string().max(2000).nullable().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(({ ctx, input }) => db.createList(ctx.user.id, input)),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        name: z.string().trim().min(1).max(120).optional(),
        description: z.string().max(2000).nullable().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireOwnedList(ctx.user.id, input.id);
      const { id, ...patch } = input;
      return db.updateList(id, patch);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      await requireOwnedList(ctx.user.id, input.id);
      await db.deleteList(input.id);
      return { ok: true };
    }),

  addItem: protectedProcedure
    .input(z.object({ listId: z.number().int().positive(), titleId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      await requireOwnedList(ctx.user.id, input.listId);
      const title = await db.getTitleById(input.titleId);
      if (!title) throw new TRPCError({ code: "NOT_FOUND", message: "Título não encontrado." });
      await db.addListItem(input.listId, input.titleId);
      return { ok: true };
    }),

  removeItem: protectedProcedure
    .input(z.object({ listId: z.number().int().positive(), titleId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      await requireOwnedList(ctx.user.id, input.listId);
      await db.removeListItem(input.listId, input.titleId);
      return { ok: true };
    }),
});
