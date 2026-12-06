import { useState } from "react";
import { Link } from "wouter";
import { Loader2, Lock, Plus, Sparkles, Globe2 } from "lucide-react";
import { toast } from "sonner";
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
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { posterUrl } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import { cn } from "@/lib/utils";

export default function Lists() {
  const lists = trpc.lists.list.useQuery();
  const refresh = useRefresh();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);

  const create = trpc.lists.create.useMutation({
    onSuccess: () => {
      toast.success("Lista criada.");
      refresh();
      setOpen(false);
      setName("");
      setDescription("");
      setIsPublic(false);
    },
    onError: error => toast.error(error.message),
  });

  return (
    <div className="container space-y-6 pt-6">
      <PageHeader
        eyebrow="Coleções"
        title="Minhas listas"
        description="Agrupe títulos por tema, ano ou humor. Você decide quais ficam só para você."
        actions={
          <Button className="rounded-full" onClick={() => setOpen(true)}>
            <Plus size={15} /> Nova lista
          </Button>
        }
      />

      {lists.isLoading && <p className="text-sm text-muted-foreground">Carregando listas…</p>}

      {lists.data?.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="Nenhuma lista ainda"
          description="Comece com “Melhores do ano”, “Para ver com alguém” ou “Filmes de domingo”."
          action={
            <Button className="rounded-full" onClick={() => setOpen(true)}>
              Criar a primeira lista
            </Button>
          }
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lists.data?.map(list => (
          <ListCard key={list.id} id={list.id} name={list.name} isPublic={list.isPublic} itemCount={list.itemCount} description={list.description} />
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Nova lista</DialogTitle>
            <DialogDescription>
              Dê um nome que você reconheça daqui a um ano.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="listName">Nome</Label>
              <Input
                id="listName"
                value={name}
                maxLength={120}
                placeholder="Melhores de 2026"
                onChange={event => setName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="listDescription">Descrição (opcional)</Label>
              <Textarea
                id="listDescription"
                value={description}
                rows={3}
                maxLength={2000}
                placeholder="O que une esses títulos?"
                onChange={event => setDescription(event.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Lista pública</p>
                <p className="text-xs text-muted-foreground">
                  Pode ser vista por quem tiver o link.
                </p>
              </div>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              disabled={!name.trim() || create.isPending}
              onClick={() =>
                create.mutate({
                  name: name.trim(),
                  description: description.trim() || null,
                  isPublic,
                })
              }>
              {create.isPending && <Loader2 size={14} className="animate-spin" />}
              Criar lista
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ListCard({
  id,
  name,
  isPublic,
  itemCount,
  description,
}: {
  id: number;
  name: string;
  isPublic: boolean;
  itemCount: number;
  description: string | null;
}) {
  const detail = trpc.lists.detail.useQuery({ id });
  const posters = (detail.data?.items ?? []).slice(0, 3);

  return (
    <Link
      href={`/lists/${id}`}
      className="group overflow-hidden rounded-2xl border border-border bg-card/50 transition hover:border-amber/40">
      <div className="relative grid h-32 grid-cols-3 gap-0.5 bg-muted">
        {posters.length > 0 ? (
          posters.map(item => (
            <img
              key={item.title.id}
              src={posterUrl(item.title.posterPath) ?? ""}
              alt=""
              className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
            />
          ))
        ) : (
          <div className="col-span-3 flex items-center justify-center text-muted-foreground">
            <Sparkles size={22} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span
          className={cn(
            "absolute bottom-2 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur",
          )}>
          {isPublic ? <Globe2 size={10} /> : <Lock size={10} />}
          {isPublic ? "Pública" : "Privada"}
        </span>
      </div>
      <div className="p-3.5">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {itemCount} {itemCount === 1 ? "título" : "títulos"}
          {description ? ` · ${description}` : ""}
        </p>
      </div>
    </Link>
  );
}
