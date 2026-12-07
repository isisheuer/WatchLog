import type { LibraryStatus } from "./format";

export type StatusFilter = "all" | LibraryStatus;
export type TypeFilter = "all" | "movie" | "tv";
export type SortKey = "recent" | "release" | "alpha" | "rating" | "mostWatched";

export type LibraryFilters = {
  type: TypeFilter;
  status: StatusFilter;
  sort: SortKey;
  q: string;
  favoritesOnly: boolean;
  genre: string;
  yearFrom: string;
  yearTo: string;
  minRating: string;
};

export const SORTS: Array<{ value: SortKey; label: string }> = [
  { value: "recent", label: "Adicionados recentemente" },
  { value: "release", label: "Data de lançamento" },
  { value: "alpha", label: "Ordem alfabética" },
  { value: "rating", label: "Melhor avaliação" },
  { value: "mostWatched", label: "Mais assistidos" },
];

export const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Tudo" },
  { value: "watched", label: "Assistidos" },
  { value: "watching", label: "Assistindo" },
  { value: "watchlist", label: "Na fila" },
  { value: "dropped", label: "Abandonados" },
];

export const TYPE_OPTIONS: Array<{ value: TypeFilter; label: string }> = [
  { value: "all", label: "Tudo" },
  { value: "movie", label: "Filmes" },
  { value: "tv", label: "Séries" },
];

export const DEFAULT_FILTERS: LibraryFilters = {
  type: "all",
  status: "all",
  sort: "recent",
  q: "",
  favoritesOnly: false,
  genre: "",
  yearFrom: "",
  yearTo: "",
  minRating: "",
};

export const FILTERS_STORAGE_KEY = "watchlog:library-filters";

const STATUS_VALUES = STATUS_TABS.map(tab => tab.value);
const TYPE_VALUES = TYPE_OPTIONS.map(option => option.value);
const SORT_VALUES = SORTS.map(option => option.value);

type FilterStorage = Pick<Storage, "getItem" | "setItem">;

function defaultStorage(): FilterStorage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/**
 * Filtros guardados na sessão do navegador. Eles sobrevivem à navegação até um
 * título e de volta, sem transformar a escolha em uma preferência permanente.
 */
export function readStoredFilters(storage: FilterStorage | null = defaultStorage()): Partial<LibraryFilters> {
  const result: Partial<LibraryFilters> = {};
  if (!storage) return result;
  try {
    const raw = storage.getItem(FILTERS_STORAGE_KEY);
    if (!raw) return result;
    const stored = JSON.parse(raw) as Partial<LibraryFilters> | null;
    if (!stored || typeof stored !== "object") return result;
    if (TYPE_VALUES.includes(stored.type as TypeFilter)) result.type = stored.type as TypeFilter;
    if (STATUS_VALUES.includes(stored.status as StatusFilter)) result.status = stored.status as StatusFilter;
    if (SORT_VALUES.includes(stored.sort as SortKey)) result.sort = stored.sort as SortKey;
    if (typeof stored.q === "string") result.q = stored.q;
    if (typeof stored.favoritesOnly === "boolean") result.favoritesOnly = stored.favoritesOnly;
    if (typeof stored.genre === "string") result.genre = stored.genre;
    if (typeof stored.yearFrom === "string") result.yearFrom = stored.yearFrom;
    if (typeof stored.yearTo === "string") result.yearTo = stored.yearTo;
    if (typeof stored.minRating === "string") result.minRating = stored.minRating;
  } catch {
    // Armazenamento indisponível ou conteúdo inválido: começa com os filtros padrão.
  }
  return result;
}

/** Parâmetros vindos de links externos (por exemplo, atalhos da Home) têm prioridade. */
export function readSearchFilters(search: string): Partial<LibraryFilters> {
  const params = new URLSearchParams(search);
  const result: Partial<LibraryFilters> = {};
  const status = params.get("status");
  if (status && STATUS_VALUES.includes(status as StatusFilter)) result.status = status as StatusFilter;
  const type = params.get("type");
  if (type && TYPE_VALUES.includes(type as TypeFilter)) result.type = type as TypeFilter;
  const sort = params.get("sort");
  if (sort && SORT_VALUES.includes(sort as SortKey)) result.sort = sort as SortKey;
  const q = params.get("q");
  if (q !== null) result.q = q;
  const genre = params.get("genre");
  if (genre) result.genre = genre;
  return result;
}

export function resolveInitialFilters(
  search: string,
  storage: FilterStorage | null = defaultStorage()
): LibraryFilters {
  return {
    ...DEFAULT_FILTERS,
    ...readStoredFilters(storage),
    ...readSearchFilters(search),
  };
}

export function saveFilters(
  filters: LibraryFilters,
  storage: FilterStorage | null = defaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters));
  } catch {
    // Sem armazenamento disponível: a página continua funcionando normalmente.
  }
}

export function countAdvancedFilters(filters: LibraryFilters): number {
  return [
    filters.genre,
    filters.yearFrom,
    filters.yearTo,
    filters.minRating,
    filters.favoritesOnly ? "favoritos" : "",
  ].filter(Boolean).length;
}

export function hasActiveFilters(filters: LibraryFilters): boolean {
  return (
    filters.status !== "all" ||
    filters.type !== "all" ||
    filters.q.trim() !== "" ||
    countAdvancedFilters(filters) > 0
  );
}

/** Rótulos curtos para mostrar, em uma linha, o que está filtrando a estante. */
export function describeActiveFilters(filters: LibraryFilters): string[] {
  const labels: string[] = [];
  if (filters.status !== "all") {
    labels.push(STATUS_TABS.find(tab => tab.value === filters.status)?.label ?? filters.status);
  }
  if (filters.type !== "all") {
    labels.push(TYPE_OPTIONS.find(option => option.value === filters.type)?.label ?? filters.type);
  }
  const q = filters.q.trim();
  if (q) labels.push(`“${q}”`);
  if (filters.genre) labels.push(filters.genre);
  if (filters.yearFrom && filters.yearTo) {
    labels.push(`${filters.yearFrom}–${filters.yearTo}`);
  } else if (filters.yearFrom) {
    labels.push(`a partir de ${filters.yearFrom}`);
  } else if (filters.yearTo) {
    labels.push(`até ${filters.yearTo}`);
  }
  if (filters.minRating) {
    labels.push(`${filters.minRating.replace(".", ",")}★ ou mais`);
  }
  if (filters.favoritesOnly) labels.push("Favoritos");
  return labels;
}
