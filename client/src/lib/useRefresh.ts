import { trpc } from "@/lib/trpc";

/** Invalida as consultas afetadas por qualquer alteração pessoal. */
export function useRefresh() {
  const utils = trpc.useUtils();
  return () => {
    void utils.library.list.invalidate();
    void utils.home.overview.invalidate();
    void utils.diary.list.invalidate();
    void utils.stats.overview.invalidate();
    void utils.profile.overview.invalidate();
    void utils.catalog.details.invalidate();
    void utils.episodes.progress.invalidate();
    void utils.lists.list.invalidate();
    void utils.lists.detail.invalidate();
  };
}
