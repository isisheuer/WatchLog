import { useState } from "react";
import { Check, Loader2, Plus } from "lucide-react";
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
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";
import { cn } from "@/lib/utils";

function ListRow({
  listId,
  name,
  isPublic,
  titleId,
  onChanged,
}: {
  listId: number;
  name: string;
  isPublic: boolean;
  titleId: number;
  onChanged: () => void;
}) {
  const detail = trpc.lists.detail.useQuery({ id: listId });
  const add = trpc.lists.addItem.useMutation({ onSuccess: () => onChanged() });
  const remove = trpc.lists.removeItem.useMutation({ onSuccess: () => onChanged() });
  const included = detail.data?.items.some(item => item.title.id === titleId) ?? false;
  const pending = add.isPending || remove.isPending;

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (included) remove.mutate({ listId, titleId });
        else add.mutate({ listId, titleId });
        toast.success(included ? `Removido de “${name}”.` : `Adicionado a “${name}”.`);
      }}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition",
        included ? "border-amber/40 bg-amber/10" : "border-border hover:bg-accent/50"
      )}>
      <span
        className={cn(
          "flex h-5 w-5 items-center justify-center rounded border",
          included ? "border-amber bg-amber text-primary-foreground" : "border-border"
        )}>
        {included && <Check size={12} strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{name}</span>
        <span className="block text-[11px] text-muted-foreground">
          {isPublic ? "Pública" : "Privada"}
        </span>
      </span>
      {pending && <Loader2 size={13} className="animate-spin text-muted-foreground" />}
    </button>
  );
}

export function AddToListDialog({
  open,
  onOpenChange,
  titleId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titleId: number;
}) {
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const lists = trpc.lists.list.useQuery(undefined, { enabled: open });
  const create = trpc.lists.create.useMutation({
    onSuccess: () => {
      setName("");
      void utils.lists.list.invalidate();
      toast.success("Lista criada.");
    },
    onError: error => toast.error(error.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Adicionar a uma lista</DialogTitle>
          <DialogDescription>
            Listas são suas coleções temáticas: favoritos, melhores do ano, maratonas.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-64 space-y-1.5 overflow-y-auto py-1">
          {lists.isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
          {lists.data?.length === 0 && (
            <p className="py-3 text-sm text-muted-foreground">Você ainda não criou listas.</p>
          )}
          {lists.data?.map(list => (
            <ListRow
              key={list.id}
              listId={list.id}
              name={list.name}
              isPublic={list.isPublic}
              titleId={titleId}
              onChanged={() => {
                void utils.lists.list.invalidate();
                void utils.lists.detail.invalidate();
              }}
            />
          ))}
        </div>

        <form
          className="flex gap-2"
          onSubmit={event => {
            event.preventDefault();
            if (!name.trim()) return;
            create.mutate({ name: name.trim() });
          }}>
          <Input
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder="Nova lista, ex.: Melhores de 2026"
            maxLength={120}
          />
          <Button type="submit" variant="secondary" disabled={!name.trim() || create.isPending}>
            <Plus size={15} /> Criar
          </Button>
        </form>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Concluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
