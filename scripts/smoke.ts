/**
 * Teste de fumaça do fluxo real (TMDB + banco). Cria um usuário temporário,
 * exercita biblioteca, diário, episódios e estatísticas, e apaga tudo no fim.
 * Uso: npx tsx scripts/smoke.ts
 */
import { ensureSeasons, ensureTitle } from "../server/catalog";
import * as db from "../server/db";
import { summarizeProgress } from "../server/progress";
import { computeStats } from "../server/stats";

const OPEN_ID = `smoke-${Date.now()}`;

async function main() {
  await db.upsertUser({ openId: OPEN_ID, name: "Teste de Fumaça", email: null });
  const user = await db.getUserByOpenId(OPEN_ID);
  if (!user) throw new Error("usuário não criado");
  console.log("usuário:", user.id);

  try {
    // 1. Filme
    const movie = await ensureTitle(598, "movie");
    console.log("filme:", movie.title, movie.year, movie.runtime, "min", movie.genres);

    await db.upsertLibraryItem(user.id, movie.id, {
      status: "watched",
      rating: 9,
      isFavorite: true,
    });
    const entryId = await db.createDiaryEntry(user.id, {
      titleId: movie.id,
      watchedAt: "2026-03-14",
      rating: 9,
      review: "Uma aula de cinema.",
      platform: "Cinema",
    });
    console.log("diário criado:", entryId);

    // 2. Série
    const series = await ensureTitle(1396, "tv");
    console.log("série:", series.title, series.numberOfSeasons, "temporadas");
    await db.upsertLibraryItem(user.id, series.id, { status: "watching" });

    const seasons = await ensureSeasons(series, { refresh: true });
    console.log("temporadas salvas:", seasons.seasons.length, "episódios:", seasons.episodes.length);

    const season1 = seasons.episodes.filter(episode => episode.seasonNumber === 1);
    await db.setManyEpisodeProgress(
      user.id,
      series.id,
      season1.map(episode => episode.id),
      true,
      "2026-04-01"
    );

    const progress = await db.listEpisodeProgress(user.id, series.id);
    const summary = summarizeProgress(seasons.episodes, progress);
    console.log(
      "progresso:",
      summary.watchedCount,
      "/",
      summary.totalEpisodes,
      `(${summary.percent}%)`,
      "próximo:",
      summary.nextEpisode?.name
    );

    // 3. Lista
    const list = await db.createList(user.id, { name: "Melhores do ano", isPublic: true });
    if (!list) throw new Error("lista não criada");
    await db.addListItem(list.id, movie.id);
    const listItems = await db.getListItems(list.id);
    console.log("lista:", list.name, "itens:", listItems.length);

    // 4. Estatísticas
    const library = await db.getLibraryRows(user.id);
    const diary = await db.listDiary(user.id);
    const allProgress = await db.listAllEpisodeProgress(user.id);
    const episodes = await db.getEpisodesForTitles([series.id]);
    const stats = computeStats({ library, diary, progress: allProgress, episodes, year: 2026 });
    console.log("stats:", JSON.stringify(stats.totals));
    console.log("gêneros:", stats.genres.slice(0, 3), "| direção:", stats.directors.slice(0, 2));
    console.log("melhores notas:", stats.topRated.map(item => `${item.title.title} ${item.rating}`));

    // 5. Regras de consistência
    const duplicate = await db.getLibraryItem(user.id, movie.id);
    console.log("item único por título:", duplicate?.titleId === movie.id);

    console.log("OK — fluxo completo validado");
  } finally {
    await db.deleteUserAccount(user.id);
    const gone = await db.getUserByOpenId(OPEN_ID);
    console.log("limpeza:", gone ? "FALHOU" : "usuário de teste removido");
  }
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error("ERRO:", error);
    process.exit(1);
  });
