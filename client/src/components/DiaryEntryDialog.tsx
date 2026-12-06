import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { StarsInput } from "@/components/Stars";
import { TitlePicker, type PickedTitle } from "@/components/TitlePicker";
import { PLATFORM_SUGGESTIONS, ratingToStars, starsToRating, todayISO } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import { cn } from "@/lib/utils";

export type DiaryEntryDraft = {
  id: number;
  titleId: number;
  watchedAt: string;
  rating: number | null;
  review: string | null;
  platform: string | null;
  isRewatch: boolean;
  title?: { title: string; posterPath: string | null; year: number | null; mediaType: "movie" | "tv"; tmdbId: number } | null;
};

export function DiaryEntryDialog({
  open,
  onOpenChange,
  fixedTitle,
  entry,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fixedTitle?: PickedTitle | null;
  entry?: DiaryEntryDraft | null;
}) {
  const refresh = useRefresh();
  const [picked, setPicked] = useState<PickedTitle | null>(fixedTitle ?? null);
  const [watchedAt, setWatchedAt] = useState(todayISO());
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [platform, setPlatform] = useState("");
  const [isRewatch, setIsRewatch] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPicked(
      fixedTitle ??
        (entry?.title
          ? {
              id: entry.titleId,
              tmdbId: entry.title.tmdbId,
              mediaType: entry.title.mediaType,
              title: entry.title.title,
              posterPath: entry.title.posterPath,
              year: entry.title.year,
            }
          : null)
    );
    setWatchedAt(entry?.watchedAt ?? todayISO());
    setRating(entry?.rating ? ratingToStars(entry.rating) : 0);
    setReview(entry?.review ?? "");
    setPlatform(entry?.platform ?? "");
    setIsRewatch(entry?.isRewatch ?? false);
  }, [open, fixedTitle, entry]);

  const create = trpc.diary.create.useMutation({
    onSuccess: () => {
      toast.success("Registro salvo no diário.");
      refresh();
      onOpenChange(false);
    },
    onError: error => toast.error(error.message),
  });

  const update = trpc.diary.update.useMutation({
    onSuccess: () => {
      toast.success("Registro atualizado.");
      refresh();
      onOpenChange(false);
    },
    onError: error => toast.error(error.message),
  });

  const remove = trpc.diary.delete.useMutation({
    onSuccess: () => {
      toast.success("Registro excluído.");
      refresh();
      setConfirmDelete(false);
      onOpenChange(false);
    },
    onError: error => toast.error(error.message),
  });

  const pending = create.isPending || update.isPending;

  const submit = () => {
    if (!picked) {
      toast.error("Escolha um título.");
      return;
    }
    const payload = {
      titleId: picked.id,
      watchedAt,
      rating: rating > 0 ? starsToRating(rating) : null,
      review: review.trim() || null,
      platform: platform.trim() || null,
      isRewatch,
    };
    if (entry) update.mutate({ id: entry.id, ...payload });
    else create.mutate(payload);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {entry ? "Editar registro" : "Novo registro no diário"}
            </DialogTitle>
            <DialogDescription>
              Cada visualização é guardada separadamente — inclusive as reassistidas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>Título</Label>
              <TitlePicker value={picked} onChange={setPicked} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="watchedAt">Quando você assistiu</Label>
                <Input
                  id="watchedAt"
                  type="date"
                  value={watchedAt}
                  max={todayISO()}
                  onChange={event => setWatchedAt(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Sua nota</Label>
                <StarsInput value={rating} onChange={setRating} size={24} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Onde assistiu</Label>
              <Input
                value={platform}
                onChange={event => setPlatform(event.target.value)}
                placeholder="Netflix, cinema, Blu-ray…"
                maxLength={120}
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PLATFORM_SUGGESTIONS.map(option => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setPlatform(option)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] transition",
                      platform === option
                        ? "border-amber/50 bg-amber/15 text-amber"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}>
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="review">Comentário ou resenha</Label>
              <Textarea
                id="review"
                value={review}
                onChange={event => setReview(event.target.value)}
                placeholder="O que ficou com você depois dos créditos?"
                rows={4}
                maxLength={8000}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-card/50 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Foi uma reassistida</p>
                <p className="text-xs text-muted-foreground">
                  O título já tinha um registro anterior.
                </p>
              </div>
              <Switch checked={isRewatch} onCheckedChange={setIsRewatch} />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            {entry ? (
              <Button
                type="button"
                variant="ghost"
                className="text-rosewood hover:text-rosewood"
                onClick={() => setConfirmDelete(true)}>
                <Trash2 size={15} /> Excluir
              </Button>
            ) : (
              <span />
            )}
            <Button type="button" onClick={submit} disabled={pending || !picked}>
              {pending && <Loader2 size={15} className="animate-spin" />}
              {entry ? "Salvar alterações" : "Adicionar ao diário"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir este registro?</AlertDialogTitle>
            <AlertDialogDescription>
              A nota e o comentário deste dia serão removidos. As estatísticas são recalculadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => entry && remove.mutate({ id: entry.id })}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
