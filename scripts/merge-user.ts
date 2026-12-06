/**
 * Transfere todos os dados de uma conta antiga para outra e remove a antiga.
 *
 * Uso:
 *   npx tsx scripts/merge-user.ts <openId-da-origem> <openId-do-destino>
 *
 * Feito para o caso de contas duplicadas com o mesmo e-mail (por exemplo, a
 * conta criada pelo login Manus e a conta criada depois pelo login Google).
 * A conta de destino precisa estar sem títulos na biblioteca para evitar
 * conflito com a restrição única (usuário + título).
 */
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../server/db";
import {
  episodeProgress,
  libraryItems,
  listItems,
  lists,
  users,
  watchEntries,
} from "../drizzle/schema";

async function countFor(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco indisponível");
  const [lib] = await db
    .select({ n: sql<number>`count(*)` })
    .from(libraryItems)
    .where(eq(libraryItems.userId, userId));
  const [dia] = await db
    .select({ n: sql<number>`count(*)` })
    .from(watchEntries)
    .where(eq(watchEntries.userId, userId));
  const [eps] = await db
    .select({ n: sql<number>`count(*)` })
    .from(episodeProgress)
    .where(eq(episodeProgress.userId, userId));
  const [ls] = await db
    .select({ n: sql<number>`count(*)` })
    .from(lists)
    .where(eq(lists.userId, userId));
  return {
    library: Number(lib.n),
    diary: Number(dia.n),
    episodes: Number(eps.n),
    lists: Number(ls.n),
  };
}

async function main() {
  const [sourceOpenId, targetOpenId] = process.argv.slice(2);
  if (!sourceOpenId || !targetOpenId) {
    console.error("Uso: npx tsx scripts/merge-user.ts <openId-origem> <openId-destino>");
    process.exit(1);
  }

  const db = await getDb();
  if (!db) throw new Error("Banco indisponível");

  const [source] = await db.select().from(users).where(eq(users.openId, sourceOpenId)).limit(1);
  const [target] = await db.select().from(users).where(eq(users.openId, targetOpenId)).limit(1);
  if (!source || !target) throw new Error("Conta de origem ou destino não encontrada");
  if (source.id === target.id) throw new Error("Origem e destino são a mesma conta");

  const targetBefore = await countFor(target.id);
  if (targetBefore.library > 0) {
    throw new Error("A conta de destino já tem títulos na biblioteca; faça a fusão manualmente.");
  }

  console.log("Antes:", { origem: await countFor(source.id), destino: targetBefore });

  const targetListIds = (
    await db.select({ id: lists.id }).from(lists).where(eq(lists.userId, target.id))
  ).map(row => row.id);
  if (targetListIds.length > 0) {
    await db.delete(listItems).where(sql`${listItems.listId} in ${targetListIds}`);
    await db.delete(lists).where(eq(lists.userId, target.id));
  }

  await db.update(libraryItems).set({ userId: target.id }).where(eq(libraryItems.userId, source.id));
  await db.update(watchEntries).set({ userId: target.id }).where(eq(watchEntries.userId, source.id));
  await db
    .update(episodeProgress)
    .set({ userId: target.id })
    .where(eq(episodeProgress.userId, source.id));
  await db.update(lists).set({ userId: target.id }).where(eq(lists.userId, source.id));

  // Preferências: aproveita nome, foto, bio e tema da conta antiga se o destino não tiver.
  await db
    .update(users)
    .set({
      displayName: target.displayName ?? source.displayName,
      avatarUrl: target.avatarUrl ?? source.avatarUrl,
      bio: target.bio ?? source.bio,
      theme: target.theme ?? source.theme,
    })
    .where(and(eq(users.id, target.id)));

  await db.delete(users).where(eq(users.id, source.id));

  console.log("Depois:", { destino: await countFor(target.id) });
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
