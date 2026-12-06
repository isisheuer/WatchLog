import { Heart } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  titleId,
  isFavorite,
  hasItem,
  className,
  withLabel = false,
}: {
  titleId: number;
  isFavorite: boolean;
  hasItem: boolean;
  className?: string;
  withLabel?: boolean;
}) {
  const refresh = useRefresh();
  const upsert = trpc.library.upsert.useMutation({
    onSuccess: () => refresh(),
    onError: error => toast.error(error.message),
  });

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      disabled={upsert.isPending}
      onClick={() => {
        upsert.mutate({
          titleId,
          isFavorite: !isFavorite,
          ...(hasItem ? {} : { status: "watchlist" as const }),
        });
        toast.success(isFavorite ? "Removido dos favoritos." : "Adicionado aos favoritos.");
      }}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-[0.98]",
        isFavorite
          ? "border-rosewood/40 bg-rosewood/10 text-rosewood"
          : "border-border bg-card/60 text-muted-foreground hover:text-foreground",
        className
      )}>
      <Heart size={13} fill={isFavorite ? "currentColor" : "none"} strokeWidth={2} />
      {withLabel && (isFavorite ? "Favorito" : "Favoritar")}
    </button>
  );
}
