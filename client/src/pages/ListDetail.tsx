import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Globe2, Loader2, Lock, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/EmptyState";
import { PosterCard, PosterGrid } from "@/components/PosterCard";
import { Skeleton } from "@/components/Skeletons";
import NotFound from "@/pages/NotFound";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";

export default function ListDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const detail = trpc.lists.detail.useQuery({ id }, { enabled: Number.isFinite(id) });
  const refresh = useRefresh();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!detail.data) return;
    setName(detail.data.list.name);
    setDescription(detail.data.list.description ?? "");
  }, [detail.data]);

  const update = trpc.lists.update.useMutation({
    onSuccess: () => {
      toast.success("Lista atualizada.");
      refresh();
      setEditOpen(false);
    },
    onError: error => toast.error(error.message),
  });

  const remove = trpc.lists.delete.useMutation({
    onSuccess: () => {
      toast.success("Lista excluída.");
      refresh();
      window.location.href = "/lists";
    },
    onError: error => toast.error(error.message),
  });

  const removeItem = trpc.lists.removeItem.useMutation({
    onSuccess: () => {
      toast.success("Título removido da lista.");
      refresh();
    },
    onError: error => toast.error(error.message),
  });

  if (detail.isLoading) {
    return (
      <div className="container space-y-4 pt-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-2/3" />
        <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[2/3] w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (detail.error) {
    if (detail.error.data?.code === "NOT_FOUND" || detail.error.data?.code === "FORBIDDEN") {
      return <NotFound />;
    }
    return (
      <div className="container pt-8 text-sm text-rosewood">{detail.error.message}</div>
    );
  }

  const data = detail.data;
  if (!data) return null;
  const { list, items, isOwner } = data;

  return (
    <div className="container space-y-6 pt-6">
      <Link
        href="/lists"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-amber">
        <ArrowLeft size={13} /> Todas as listas
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber">
              Lista
            </p>
            <h1 className="font-display text-3xl font-medium leading-tight tracking-tight">
              {list.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              {list.isPublic ? <Globe2 size={11} /> : <Lock size={11} />}
              {list.isPublic ? "Pública" : "Privada"} · {items.length}{" "}
              {items.length === 1 ? "título" : "títulos"}
            </p>
          </div>
          {isOwner && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => setEditOpen(true)}>
                <Pencil size={13} /> Editar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full text-rosewood hover:text-rosewood"
                onClick={() => setDeleteOpen(true)}>
                <Trash2 size={13} />
              </Button>
            </div>
          )}
        </div>
        {list.description && (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {list.description}
          </p>
        )}
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Esta lista está vazia"
          description={
            isOwner
              ? "Abra qualquer título e toque em “Lista” para adicioná-lo aqui."
              : "O dono ainda não adicionou títulos."
          }
          action={
            isOwner ? (
              <Button asChild className="rounded-full">
                <Link href="/search">
                  <Plus size={14} /> Buscar títulos
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <PosterGrid>
          {items.map(({ title }) => (
            <div key={title.id} className="relative">
              <PosterCard title={title} />
              {isOwner && (
                <button
                  type="button"
                  aria-label={`Remover ${title.title} da lista`}
                  onClick={() => removeItem.mutate({ listId: list.id, titleId: title.id })}
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-rosewood">
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </PosterGrid>
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Editar lista</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" value={name} maxLength={120} onChange={event => setName(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={description}
                rows={3}
                maxLength={2000}
                onChange={event => setDescription(event.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Lista pública</p>
                <p className="text-xs text-muted-foreground">Visível por quem tiver o link.</p>
              </div>
              <Switch
                checked={list.isPublic}
                onCheckedChange={value => update.mutate({ id: list.id, isPublic: value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              disabled={!name.trim() || update.isPending}
              onClick={() =>
                update.mutate({
                  id: list.id,
                  name: name.trim(),
                  description: description.trim() || null,
                })
              }>
              {update.isPending && <Loader2 size={14} className="animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir a lista “{list.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              A lista e suas associações serão apagadas. Os títulos continuam na sua biblioteca.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => remove.mutate({ id: list.id })}>
              Excluir lista
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
