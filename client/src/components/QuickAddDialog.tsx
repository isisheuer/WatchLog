import { Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FavoriteButton } from "@/components/FavoriteButton";
import { StatusPicker } from "@/components/StatusPicker";
import { posterUrl, type MediaType } from "@/lib/format";
import { trpc } from "@/lib/trpc";

export function QuickAddDialog({
  hit,
  onClose,
}: {
  hit: { tmdbId: number; mediaType: MediaType; title: string; year?: number | null } | null;
  onClose: () => void;
}) {
  const details = trpc.catalog.details.useQuery(
    { tmdbId: hit?.tmdbId ?? 0, mediaType: hit?.mediaType ?? "movie" },
    { enabled: Boolean(hit) }
  );

  const title = details.data?.title;
  const item = details.data?.libraryItem;

  return (
    <Dialog open={Boolean(hit)} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Adicionar à biblioteca</DialogTitle>
          <DialogDescription>
            Escolha o status. Você pode mudar depois, a qualquer momento.
          </DialogDescription>
        </DialogHeader>

        {details.isLoading && (
          <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
            <Loader2 size={16} className="animate-spin" /> Buscando informações do TMDB…
          </div>
        )}

        {details.error && (
          <p className="rounded-lg border border-rosewood/30 bg-rosewood/10 px-3 py-2.5 text-sm text-rosewood">
            {details.error.message}
          </p>
        )}

        {title && (
          <div className="space-y-4">
            <div className="flex gap-3">
              {posterUrl(title.posterPath) ? (
                <img
                  src={posterUrl(title.posterPath) ?? ""}
                  alt=""
                  className="h-28 w-[74px] rounded-lg object-cover"
                />
              ) : (
                <div className="h-28 w-[74px] rounded-lg bg-muted" />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-display text-lg leading-tight">{title.title}</p>
                <p className="text-xs text-muted-foreground">
                  {title.year ?? "—"} · {title.mediaType === "tv" ? "Série" : "Filme"}
                  {title.runtime ? ` · ${title.runtime} min` : ""}
                </p>
                <p className="line-clamp-3 pt-1 text-xs leading-relaxed text-muted-foreground">
                  {title.overview ?? "Sem sinopse em português."}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Status
              </p>
              <StatusPicker titleId={title.id} current={item?.status ?? null} />
            </div>

            <div className="flex items-center justify-between">
              <FavoriteButton
                titleId={title.id}
                isFavorite={item?.isFavorite ?? false}
                hasItem={Boolean(item)}
                withLabel
              />
              <Button asChild variant="ghost" size="sm">
                <Link href={`/title/${title.mediaType}/${title.tmdbId}`}>Ver detalhes</Link>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
