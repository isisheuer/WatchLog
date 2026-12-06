/**
 * Refaz o casamento de uma série importada do TV Time escolhendo o candidato
 * do TMDB que realmente contém os episódios assistidos.
 *
 * Uso:
 *   npx tsx scripts/rematch-series.ts <import.json> <openId> "<nome no TV Time>"
 *
 * O script remove o progresso e o registo da série errada (apenas o que foi
 * importado com a plataforma "TV Time") e importa a versão correta.
 */
import fs from "node:fs";
import { and, eq } from "drizzle-orm";
import { ensureSeasons, ensureTitle } from "../server/catalog";
import { getDb } from "../server/db";
import {
  episodeProgress,
  libraryItems,
  titles,
  users,
  watchEntries,
} from "../drizzle/schema";
import { searchTitles } from "../server/tmdb";

type SeriesEntry = {
  name: string;
  episodes: Array<{ season: number; episode: number; date: string }>;
};

const PLATFORM = "TV Time";

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const [jsonPath, openId, seriesName] = process.argv.slice(2);
  if (!jsonPath || !openId || !seriesName) {
    console.error("Uso: npx tsx scripts/rematch-series.ts <import.json> <openId> <nome>");
    process.exit(1);
  }

  const db = await getDb();
  if (!db) throw new Error("Banco indisponível");

  const [user] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  if (!user) throw new Error("Usuário não encontrado");

  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as { series: SeriesEntry[] };
  const show = data.series.find(item => item.name === seriesName);
  if (!show) throw new Error(`Série ${seriesName} não está no JSON`);

  const watched = new Set(show.episodes.map(item => `${item.season}-${item.episode}`));
  console.log(`${seriesName}: ${watched.size} episódios no backup`);

  // Candidatos atuais: títulos com o mesmo nome já importados para o usuário.
  const current = await db
    .select({ id: titles.id, tmdbId: titles.tmdbId, title: titles.title })
    .from(titles)
    .where(eq(titles.title, seriesName));

  // `--tmdb=ID` força um candidato específico (útil quando a busca não o traz).
  const forced = Number(process.argv.find(arg => arg.startsWith("--tmdb="))?.split("=")[1] ?? 0);
  const { hits } = await searchTitles(seriesName, 1, "tv", "en-US");
  if (forced > 0) {
    hits.unshift({ tmdbId: forced, mediaType: "tv", title: seriesName, overview: null, posterPath: null, backdropPath: null, releaseDate: null, year: null, tmdbRating: null });
  }
  console.log("candidatos:", hits.slice(0, 8).map(hit => `${hit.title} (${hit.year}) #${hit.tmdbId}`));

  let best: { tmdbId: number; coverage: number; watchedCount: number } | null = null;

  for (const hit of hits.slice(0, forced > 0 ? 9 : 8)) {
    const title = await ensureTitle(hit.tmdbId, "tv");
    const total = title.numberOfEpisodes ?? 0;
    if (total > 0 && total < watched.size * 0.5) {
      console.log(`  - ${hit.title} #${hit.tmdbId}: ${total} episódios — descartado (pouco conteúdo)`);
      continue;
    }

    const { episodes } = await ensureSeasons(title);
    const available = new Set(episodes.map(ep => `${ep.seasonNumber}-${ep.episodeNumber}`));
    let covered = 0;
    for (const key of watched) if (available.has(key)) covered += 1;
    const coverage = watched.size > 0 ? covered / watched.size : 0;
    console.log(
      `  - ${hit.title} #${hit.tmdbId}: ${episodes.length} episódios no TMDB, cobre ${covered}/${watched.size} (${(coverage * 100).toFixed(1)}%)`
    );

    if (!best || coverage > best.coverage) {
      best = { tmdbId: hit.tmdbId, coverage, watchedCount: covered };
    }
    if (coverage > 0.9) break;
    await sleep(120);
  }

  if (!best || best.coverage < 0.5) {
    console.log("Nenhum candidato com cobertura suficiente; nada foi alterado.");
    return;
  }

  const target = await ensureTitle(best.tmdbId, "tv");
  const { episodes } = await ensureSeasons(target);
  const byNumber = new Map(episodes.map(ep => [`${ep.seasonNumber}-${ep.episodeNumber}`, ep]));

  // Remove o que foi importado para a série errada (mesmo nome, outro TMDB id).
  for (const wrong of current.filter(row => row.tmdbId !== best!.tmdbId)) {
    const removedProgress = await db
      .delete(episodeProgress)
      .where(and(eq(episodeProgress.userId, user.id), eq(episodeProgress.titleId, wrong.id)));
    const removedItems = await db
      .delete(libraryItems)
      .where(and(eq(libraryItems.userId, user.id), eq(libraryItems.titleId, wrong.id)));
    await db
      .delete(watchEntries)
      .where(
        and(
          eq(watchEntries.userId, user.id),
          eq(watchEntries.titleId, wrong.id),
          eq(watchEntries.platform, PLATFORM)
        )
      );
    console.log(`Removida a série errada #${wrong.tmdbId} (${wrong.title})`);
    void removedProgress;
    void removedItems;
  }

  let imported = 0;
  for (const item of show.episodes) {
    const episode = byNumber.get(`${item.season}-${item.episode}`);
    if (!episode) continue;
    await db
      .insert(episodeProgress)
      .values({
        userId: user.id,
        titleId: target.id,
        episodeId: episode.id,
        watched: true,
        watchedAt: item.date,
      })
      .onDuplicateKeyUpdate({ set: { watched: true, watchedAt: item.date } });
    imported += 1;
  }

  const today = new Date().toISOString().slice(0, 10);
  const aired = episodes.filter(ep => !ep.airDate || ep.airDate <= today).length;
  const status = aired > 0 && imported < aired ? "watching" : "watched";

  const existing = await db
    .select({ id: libraryItems.id })
    .from(libraryItems)
    .where(and(eq(libraryItems.userId, user.id), eq(libraryItems.titleId, target.id)))
    .limit(1);
  if (existing.length === 0) {
    await db.insert(libraryItems).values({
      userId: user.id,
      titleId: target.id,
      status,
      isFavorite: false,
    });
  }

  const lastDate = show.episodes.reduce(
    (latest, item) => (item.date > latest ? item.date : latest),
    show.episodes[0].date
  );
  const diary = await db
    .select({ id: watchEntries.id })
    .from(watchEntries)
    .where(
      and(
        eq(watchEntries.userId, user.id),
        eq(watchEntries.titleId, target.id),
        eq(watchEntries.watchedAt, lastDate)
      )
    )
    .limit(1);
  if (diary.length === 0) {
    await db.insert(watchEntries).values({
      userId: user.id,
      titleId: target.id,
      watchedAt: lastDate,
      platform: PLATFORM,
      isRewatch: false,
      rating: null,
      review: null,
    });
  }

  console.log(
    `OK: ${target.title} (#${target.tmdbId}) com ${imported} episódios, status ${status}, diário em ${lastDate}`
  );
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
