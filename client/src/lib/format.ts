import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export type MediaType = "movie" | "tv";
export type LibraryStatus = "watched" | "watchlist" | "watching" | "dropped";

export function tmdbImage(
  path: string | null | undefined,
  size: "w92" | "w154" | "w185" | "w300" | "w342" | "w500" | "w780" | "original" = "w342"
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export const posterUrl = (path: string | null | undefined) => tmdbImage(path, "w342");
export const posterSmall = (path: string | null | undefined) => tmdbImage(path, "w185");
export const backdropUrl = (path: string | null | undefined) => tmdbImage(path, "w780");
export const stillUrl = (path: string | null | undefined) => tmdbImage(path, "w300");

export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "—";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${String(rest).padStart(2, "0")}min`;
}

export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  return `${hours.toFixed(hours < 10 ? 1 : 0).replace(".", ",")} h`;
}

export function formatDate(iso: string | null | undefined, pattern = "d 'de' MMM 'de' yyyy"): string {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), pattern, { locale: ptBR });
  } catch {
    return iso;
  }
}

export function formatShortDate(iso: string | null | undefined): string {
  return formatDate(iso, "d MMM yyyy");
}

export function monthLabel(yearMonth: string): string {
  try {
    const label = format(parseISO(`${yearMonth}-01`), "MMMM 'de' yyyy", { locale: ptBR });
    return label.charAt(0).toUpperCase() + label.slice(1);
  } catch {
    return yearMonth;
  }
}

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Internal ratings are stored as 1–10 (half stars). */
export function ratingToStars(rating: number | null | undefined): number {
  if (!rating) return 0;
  return rating / 2;
}

export function starsToRating(stars: number): number {
  return Math.round(stars * 2);
}

export const STATUS_LABELS: Record<LibraryStatus, string> = {
  watched: "Já assisti",
  watchlist: "Quero assistir",
  watching: "Assistindo",
  dropped: "Abandonei",
};

export const STATUS_SHORT: Record<LibraryStatus, string> = {
  watched: "Assistido",
  watchlist: "Na fila",
  watching: "Assistindo",
  dropped: "Abandonado",
};

export function mediaLabel(mediaType: MediaType): string {
  return mediaType === "movie" ? "Filme" : "Série";
}

export function yearLabel(year: number | null | undefined): string {
  return year ? String(year) : "—";
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function initials(name: string | null | undefined): string {
  if (!name) return "W";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return "Boa madrugada";
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trimEnd()}…`;
}

export const PLATFORM_SUGGESTIONS = [
  "Netflix",
  "Prime Video",
  "Max",
  "Disney+",
  "Apple TV+",
  "Globoplay",
  "Cinema",
  "Mídia física",
];
