import { useMemo, useState } from "react";
import { Link } from "wouter";
import { CalendarDays, MoreHorizontal, NotebookPen, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DiaryEntryDialog, type DiaryEntryDraft } from "@/components/DiaryEntryDialog";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Stars } from "@/components/Stars";
import { formatDate, monthLabel, posterSmall, ratingToStars } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import { cn } from "@/lib/utils";

export default function Diary() {
  const { data, isLoading } = trpc.diary.list.useQuery({ limit: 300 });
  const refresh = useRefresh();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DiaryEntryDraft | null>(null);
  const [deleting, setDeleting] = useState<DiaryEntryDraft | null>(null);
  const [year, setYear] = useState<string>("all");

  const remove = trpc.diary.delete.useMutation({
    onSuccess: () => {
      toast.success("Registro excluído.");
      refresh();
      setDeleting(null);
    },
    onError: error => toast.error(error.message),
  });

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const row of data ?? []) set.add(row.entry.watchedAt.slice(0, 4));
    return Array.from(set).sort().reverse();
  }, [data]);

  const filtered = useMemo(
    () =>
      (data ?? []).filter(row => year === "all" || row.entry.watchedAt.startsWith(year)),
    [data, year]
  );

  const groups = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const row of filtered) {
      const key = row.entry.watchedAt.slice(0, 7);
      const bucket = map.get(key) ?? [];
      bucket.push(row);
      map.set(key, bucket);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="container space-y-6 pt-6">
      <PageHeader
        eyebrow="Cronologia"
        title="Diário"
        description="Cada ida ao cinema, cada maratona. Reassistir não apaga a primeira vez."
        actions={
          <Button className="rounded-full" onClick={() => setDialogOpen(true)}>
            <Plus size={15} /> Novo registro
          </Button>
        }
      />

      {years.length > 1 && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setYear("all")}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-xs transition",
              year === "all" ? "bg-secondary font-medium" : "text-muted-foreground"
            )}>
            Todos os anos
          </button>
          {years.map(value => (
            <button
              key={value}
              type="button"
              onClick={() => setYear(value)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs transition",
                year === value ? "bg-secondary font-medium" : "text-muted-foreground"
              )}>
              {value}
            </button>
          ))}
        </div>
      )}

      {isLoading && <p className="text-sm text-muted-foreground">Carregando o diário…</p>}

      {!isLoading && filtered.length === 0 && (
        <EmptyState
          icon={NotebookPen}
          title="O diário está em branco"
          description="Registre o último filme que você viu — com data, nota e uma frase sobre o que ficou."
          action={
            <Button className="rounded-full" onClick={() => setDialogOpen(true)}>
              Escrever o primeiro registro
            </Button>
          }
        />
      )}

      <div className="space-y-10">
        {groups.map(([month, rows]) => (
          <section key={month} className="space-y-3">
            <div className="sticky top-14 z-10 -mx-1 flex items-center gap-3 bg-background/85 px-1 py-2 backdrop-blur lg:top-0">
              <h2 className="font-display text-lg font-medium">{monthLabel(month)}</h2>
              <span className="text-[11px] text-muted-foreground">
                {rows.length} {rows.length === 1 ? "registro" : "registros"}
              </span>
              <div className="perforation flex-1" />
            </div>

            <div className="space-y-2.5">
              {rows.map(({ entry, title }) => {
                const draft: DiaryEntryDraft = {
                  id: entry.id,
                  titleId: entry.titleId,
                  watchedAt: entry.watchedAt,
                  rating: entry.rating,
                  review: entry.review,
                  platform: entry.platform,
                  isRewatch: entry.isRewatch,
                  title,
                };
                return (
                  <article
                    key={entry.id}
                    className="group flex gap-3 rounded-xl border border-border bg-card/50 p-3 transition hover:border-amber/30">
                    <Link href={`/title/${title.mediaType}/${title.tmdbId}`} className="shrink-0">
                      {posterSmall(title.posterPath) ? (
                        <img
                          src={posterSmall(title.posterPath) ?? ""}
                          alt=""
                          className="h-[84px] w-14 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-[84px] w-14 rounded-lg bg-muted" />
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/title/${title.mediaType}/${title.tmdbId}`}
                            className="block truncate text-sm font-medium hover:text-amber">
                            {title.title}
                          </Link>
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={11} />
                              {formatDate(entry.watchedAt, "d MMM yyyy")}
                            </span>
                            {entry.platform && <span>· {entry.platform}</span>}
                            {entry.isRewatch && (
                              <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px]">
                                reassistida
                              </span>
                            )}
                          </p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label="Opções do registro"
                              className="rounded-full p-1 text-muted-foreground opacity-70 transition hover:bg-accent hover:text-foreground group-hover:opacity-100">
                              <MoreHorizontal size={16} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(draft);
                                setDialogOpen(true);
                              }}>
                              <Pencil size={14} /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-rosewood focus:text-rosewood"
                              onClick={() => setDeleting(draft)}>
                              <Trash2 size={14} /> Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {entry.rating ? (
                        <Stars
                          value={ratingToStars(entry.rating)}
                          size={13}
                          className="mt-1.5"
                          showValue
                        />
                      ) : (
                        <p className="mt-1.5 text-[11px] text-muted-foreground/70">Sem nota</p>
                      )}

                      {entry.review && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-foreground/80">
                          “{entry.review}”
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <DiaryEntryDialog
        open={dialogOpen}
        onOpenChange={open => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        entry={editing}
      />

      <AlertDialog open={Boolean(deleting)} onOpenChange={open => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir este registro?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.title?.title ?? "Este registro"} — a nota e o comentário deste dia serão
              removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleting && remove.mutate({ id: deleting.id })}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
