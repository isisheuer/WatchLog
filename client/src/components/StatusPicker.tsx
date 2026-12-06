import { Bookmark, Check, Loader2, Play, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import type { LibraryStatus } from "@/lib/format";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: LibraryStatus; label: string; icon: typeof Check }> = [
  { value: "watched", label: "Já assisti", icon: Check },
  { value: "watchlist", label: "Quero assistir", icon: Bookmark },
  { value: "watching", label: "Assistindo", icon: Play },
  { value: "dropped", label: "Abandonei", icon: X },
];

const ACTIVE_STYLES: Record<LibraryStatus, string> = {
  watched: "border-amber bg-amber text-primary-foreground",
  watchlist: "border-slate-blue bg-slate-blue text-white",
  watching: "border-sea bg-sea text-white",
  dropped: "border-rosewood bg-rosewood text-white",
};

export function StatusPicker({
  titleId,
  current,
  compact = false,
  className,
}: {
  titleId: number;
  current: LibraryStatus | null | undefined;
  compact?: boolean;
  className?: string;
}) {
  const refresh = useRefresh();
  const upsert = trpc.library.upsert.useMutation({
    onSuccess: (_data, variables) => {
      refresh();
      if (variables.status) {
        const label = OPTIONS.find(option => option.value === variables.status)?.label;
        toast.success(`Marcado como “${label}”.`);
      }
    },
    onError: error => toast.error(error.message),
  });

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {OPTIONS.map(option => {
        const active = current === option.value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={upsert.isPending}
            onClick={() => upsert.mutate({ titleId, status: option.value })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-[0.98]",
              active
                ? ACTIVE_STYLES[option.value]
                : "border-border bg-card/60 text-muted-foreground hover:border-amber/40 hover:text-foreground",
              compact && "px-2.5 py-1 text-[11px]"
            )}>
            {upsert.isPending && active ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <option.icon size={12} strokeWidth={2.2} />
            )}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
