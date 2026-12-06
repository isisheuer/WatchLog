/**
 * Importa o histórico do TV Time (export GDPR) para a estante de um usuário.
 *
 * Uso:
 *   npx tsx scripts/import-tvtime.ts <caminho-do-import.json> <openId-do-usuario> [--limit-movies=N] [--limit-series=N]
 *
 * O JSON vem do export do TV Time já normalizado:
 *   { movies: [{name, date, release?, rewatch?}], series: [{name, episodes:[{season, episode, date}]}] }
 *
 * Regras:
 * - Filmes assistidos → biblioteca com status "watched" + registro no diário na data do TV Time.
 * - Séries → episódios marcados com a data de cada um, status "watched" se todos os
 *   episódios já exibidos estão vistos, senão "watching", e um registro no diário
 *   na data do último episódio.
 * - Nada é sobrescrito: títulos já existentes só recebem o que faltar.
 * - O TV Time não exporta o valor das notas, então nenhuma avaliação é importada.
 */
import fs from "node:fs";
import { and, eq } from "drizzle-orm";
import { ensureSeasons, ensureTitle } from "../server/catalog";
import { getDb } from "../server/db";
import { episodeProgress, libraryItems, users, watchEntries } from "../drizzle/schema";
import { searchTitles, type MediaType, type SearchHit } from "../server/tmdb";

type MovieEntry = { name: string; date: string; release?: string | null; rewatch?: boolean };
type SeriesEntry = {
  name: string;
  episodes: Array<{ season: number; episode: number; date: string }>;
};

const PLATFORM = "TV Time";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** Escolhe o resultado mais provável para o nome do TV Time. */
function pickBest(hits: SearchHit[], name: string, type: MediaType, year?: number | null) {
  const target = normalize(name);
  const candidates = hits.filter(hit => hit.mediaType === type);
  if (candidates.length === 0) return null;

  const score = (hit: SearchHit) => {
    const title = normalize(hit.title);
    let value = 0;
    if (title === target) value += 100;
    else if (title.startsWith(target) || target.startsWith(title)) value += 60;
    else if (title.includes(target) || target.includes(title)) value += 30;
    if (year && hit.year) {
      const gap = Math.abs(hit.year - year);
      if (gap === 0) value += 40;
      else if (gap <= 1) value += 25;
      else if (gap <= 3) value += 10;
    }
    if (hit.posterPath) value += 5;
    return value;
  };

  const ranked = [...candidates].sort((a, b) => score(b) - score(a));
  return score(ranked[0]) >= 30 ? ranked[0] : null;
}

async function findTitle(name: string, type: MediaType, year?: number | null) {
  for (const query of [name, name.replace(/\s*\((\d{4})\)\s*$/, "")]) {
    // O TV Time guarda os nomes originais; buscar em inglês melhora o casamento.
    const { hits } = await searchTitles(query, 1, type, "en-US");
    const best = pickBest(hits, name, type, year);
    if (best) return best;
    await sleep(80);
  }
  return null;
}

async function hasDiaryEntry(userId: number, titleId: number, date: string) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db
    .select({ id: watchEntries.id })
    .from(watchEntries)
    .where(
      and(
        eq(watchEntries.userId, userId),
        eq(watchEntries.titleId, titleId),
        eq(watchEntries.watchedAt, date)
      )
    )
    .limit(1);
  return rows.length > 0;
}

async function hasLibraryItem(userId: number, titleId: number) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db
    .select({ id: libraryItems.id })
    .from(libraryItems)
    .where(and(eq(libraryItems.userId, userId), eq(libraryItems.titleId, titleId)))
    .limit(1);
  return rows.length > 0;
}

async function main() {
  const [jsonPath, openId] = process.argv.slice(2).filter(arg => !arg.startsWith("--"));
  const limitMovies = Number(process.argv.find(a => a.startsWith("--limit-movies="))?.split("=")[1] ?? 0);
  const limitSeries = Number(process.argv.find(a => a.startsWith("--limit-series="))?.split("=")[1] ?? 0);

  if (!jsonPath || !openId) {
    console.error("Uso: npx tsx scripts/import-tvtime.ts <import.json> <openId> [--limit-movies=N] [--limit-series=N]");
    process.exit(1);
  }

  const db = await getDb();
  if (!db) throw new Error("Banco indisponível");

  const [user] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  if (!user) throw new Error(`Usuário não encontrado: ${openId}`);

  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as {
    movies: MovieEntry[];
    series: SeriesEntry[];
  };

  const movies = limitMovies > 0 ? data.movies.slice(0, limitMovies) : data.movies;
  const series = limitSeries > 0 ? data.series.slice(0, limitSeries) : data.series;

  const report = {
    user: { id: user.id, email: user.email },
    movies: { total: movies.length, matched: 0, skipped: 0, unmatched: [] as string[] },
    series: {
      total: series.length,
      matched: 0,
      skipped: 0,
      episodes: 0,
      unmatched: [] as string[],
      unknownEpisodes: [] as string[],
    },
  };

  console.log(`Usuário ${user.id} (${user.email}) · ${movies.length} filmes · ${series.length} séries`);

  for (const [index, movie] of movies.entries()) {
    try {
      const releaseYear = movie.release ? Number(movie.release.slice(0, 4)) : null;
      const hit = await findTitle(
        movie.name,
        "movie",
        releaseYear && releaseYear > 1888 ? releaseYear : null
      );
      if (!hit) {
        report.movies.unmatched.push(movie.name);
        console.log(`  ✗ filme não encontrado: ${movie.name}`);
        continue;
      }

      const title = await ensureTitle(hit.tmdbId, "movie");
      const existed = await hasLibraryItem(user.id, title.id);
      if (!existed) {
        await db.insert(libraryItems).values({
          userId: user.id,
          titleId: title.id,
          status: "watched",
          isFavorite: false,
        });
      }

      if (!(await hasDiaryEntry(user.id, title.id, movie.date))) {
        await db.insert(watchEntries).values({
          userId: user.id,
          titleId: title.id,
          watchedAt: movie.date,
          platform: PLATFORM,
          isRewatch: Boolean(movie.rewatch),
          rating: null,
          review: null,
        });
      }

      report.movies.matched += 1;
      if (existed) report.movies.skipped += 1;
    } catch (error) {
      report.movies.unmatched.push(movie.name);
      console.log(`  ! erro em ${movie.name}: ${(error as Error).message}`);
    }

    if ((index + 1) % 10 === 0) {
      console.log(`  filmes: ${index + 1}/${movies.length} (${report.movies.matched} importados)`);
    }
    await sleep(120);
  }

  for (const [index, show] of series.entries()) {
    try {
      const hit = await findTitle(show.name, "tv");
      if (!hit) {
        report.series.unmatched.push(show.name);
        console.log(`  ✗ série não encontrada: ${show.name}`);
        await sleep(120);
        continue;
      }

      const title = await ensureTitle(hit.tmdbId, "tv");
      const { episodes } = await ensureSeasons(title);

      const byNumber = new Map<string, { id: number; airDate: string | null }>();
      for (const episode of episodes) {
        byNumber.set(`${episode.seasonNumber}-${episode.episodeNumber}`, {
          id: episode.id,
          airDate: episode.airDate,
        });
      }

      const today = new Date().toISOString().slice(0, 10);
      let watchedCount = 0;
      let unknown = 0;
      for (const item of show.episodes) {
        const episode = byNumber.get(`${item.season}-${item.episode}`);
        if (!episode) {
          unknown += 1;
          continue;
        }
        await db
          .insert(episodeProgress)
          .values({
            userId: user.id,
            titleId: title.id,
            episodeId: episode.id,
            watched: true,
            watchedAt: item.date,
          })
          .onDuplicateKeyUpdate({ set: { watched: true, watchedAt: item.date } });
        watchedCount += 1;
      }

      const aired = episodes.filter(
        episode => !episode.airDate || episode.airDate <= today
      ).length;
      const status = aired > 0 && watchedCount < aired ? "watching" : "watched";

      const existed = await hasLibraryItem(user.id, title.id);
      if (!existed) {
        await db.insert(libraryItems).values({
          userId: user.id,
          titleId: title.id,
          status,
          isFavorite: false,
        });
      }

      const lastDate = show.episodes.reduce(
        (latest, item) => (item.date > latest ? item.date : latest),
        show.episodes[0]?.date ?? today
      );
      if (!(await hasDiaryEntry(user.id, title.id, lastDate))) {
        await db.insert(watchEntries).values({
          userId: user.id,
          titleId: title.id,
          watchedAt: lastDate,
          platform: PLATFORM,
          isRewatch: false,
          rating: null,
          review: null,
        });
      }

      report.series.matched += 1;
      report.series.episodes += watchedCount;
      if (unknown > 0) report.series.unknownEpisodes.push(`${show.name} (${unknown})`);
      if (existed) report.series.skipped += 1;
    } catch (error) {
      report.series.unmatched.push(show.name);
      console.log(`  ! erro em ${show.name}: ${(error as Error).message}`);
    }

    if ((index + 1) % 5 === 0) {
      console.log(
        `  séries: ${index + 1}/${series.length} (${report.series.matched} importadas, ${report.series.episodes} episódios)`
      );
    }
    await sleep(120);
  }

  const reportPath = jsonPath.replace(/import\.json$/, "relatorio-importacao.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log("Relatório:", reportPath);
  console.log(JSON.stringify(report, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
