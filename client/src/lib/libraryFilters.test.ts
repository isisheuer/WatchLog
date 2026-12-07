import { describe, expect, it } from "vitest";
import {
  countAdvancedFilters,
  DEFAULT_FILTERS,
  describeActiveFilters,
  FILTERS_STORAGE_KEY,
  hasActiveFilters,
  readSearchFilters,
  resolveInitialFilters,
  saveFilters,
  type LibraryFilters,
} from "./libraryFilters";

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    data,
  };
}

describe("filtros da biblioteca", () => {
  it("começa com os filtros padrão quando não há nada guardado", () => {
    expect(resolveInitialFilters("", fakeStorage())).toEqual(DEFAULT_FILTERS);
  });

  it("restaura os filtros guardados na sessão ao voltar para a biblioteca", () => {
    const storage = fakeStorage();
    saveFilters({ ...DEFAULT_FILTERS, status: "watching", type: "tv", q: "dark" }, storage);

    expect(resolveInitialFilters("", storage)).toMatchObject({
      status: "watching",
      type: "tv",
      q: "dark",
    });
  });

  it("dá prioridade aos parâmetros da URL sobre os filtros guardados", () => {
    const storage = fakeStorage();
    saveFilters({ ...DEFAULT_FILTERS, status: "watching" }, storage);

    expect(resolveInitialFilters("?status=watchlist&genre=Drama", storage)).toMatchObject({
      status: "watchlist",
      genre: "Drama",
    });
  });

  it("ignora valores inválidos ou conteúdo corrompido no armazenamento", () => {
    const storage = fakeStorage({
      [FILTERS_STORAGE_KEY]: JSON.stringify({ status: "invalido", type: "livro", sort: "aleatorio" }),
    });
    expect(resolveInitialFilters("", storage)).toEqual(DEFAULT_FILTERS);

    const corrupted = fakeStorage({ [FILTERS_STORAGE_KEY]: "{não é json" });
    expect(resolveInitialFilters("", corrupted)).toEqual(DEFAULT_FILTERS);
  });

  it("lê status, tipo, ordenação, busca e gênero da URL", () => {
    expect(readSearchFilters("?status=watched&type=movie&sort=rating&q=matrix&genre=Ação")).toEqual({
      status: "watched",
      type: "movie",
      sort: "rating",
      q: "matrix",
      genre: "Ação",
    });
  });

  it("detecta filtros ativos para exibir o botão de limpar", () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, q: "   " })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, status: "watching" })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, type: "movie" })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, q: "dark" })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, genre: "Drama" })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, favoritesOnly: true })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, yearFrom: "2020" })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, minRating: "4" })).toBe(true);
  });

  it("conta apenas os filtros do painel avançado no selo", () => {
    const filters: LibraryFilters = {
      ...DEFAULT_FILTERS,
      status: "watching",
      genre: "Drama",
      yearFrom: "2020",
      favoritesOnly: true,
    };
    expect(countAdvancedFilters(filters)).toBe(3);
  });

  it("descreve os filtros ativos em rótulos curtos", () => {
    expect(describeActiveFilters(DEFAULT_FILTERS)).toEqual([]);
    expect(
      describeActiveFilters({
        ...DEFAULT_FILTERS,
        status: "watching",
        type: "tv",
        q: " dark ",
        genre: "Drama",
        yearFrom: "2020",
        yearTo: "2024",
        minRating: "4.5",
        favoritesOnly: true,
      })
    ).toEqual(["Assistindo", "Séries", "“dark”", "Drama", "2020–2024", "4,5★ ou mais", "Favoritos"]);
    expect(describeActiveFilters({ ...DEFAULT_FILTERS, yearFrom: "2020" })).toEqual([
      "a partir de 2020",
    ]);
    expect(describeActiveFilters({ ...DEFAULT_FILTERS, yearTo: "1999" })).toEqual(["até 1999"]);
  });

  it("funciona sem armazenamento disponível", () => {
    expect(() => saveFilters(DEFAULT_FILTERS, null)).not.toThrow();
    expect(resolveInitialFilters("", null)).toEqual(DEFAULT_FILTERS);
  });
});
