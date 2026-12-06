import { useEffect, useState } from "react";
import { Link } from "wouter";
import {
  BookMarked,
  Check,
  Globe2,
  Loader2,
  LogOut,
  Moon,
  Pencil,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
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
import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/_core/hooks/useAuth";
import { useTheme, type ThemeMode } from "@/contexts/ThemeContext";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

const THEMES: Array<{ value: ThemeMode; label: string; hint: string; icon: typeof Sun }> = [
  { value: "light", label: "Claro", hint: "Papel de programa", icon: Sun },
  { value: "dark", label: "Escuro", hint: "Sala de projeção", icon: Moon },
  { value: "system", label: "Automático", hint: "Segue o aparelho", icon: Globe2 },
];

export default function Profile() {
  const { user, logout } = useAuth();
  const { mode, setMode } = useTheme();
  const { data } = trpc.profile.overview.useQuery();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName ?? user.name ?? "");
    setAvatarUrl(user.avatarUrl ?? "");
    setBio(user.bio ?? "");
  }, [user]);

  const update = trpc.profile.update.useMutation({
    onSuccess: () => {
      toast.success("Perfil atualizado.");
      setEditOpen(false);
      void utils.auth.me.invalidate();
      void utils.profile.overview.invalidate();
    },
    onError: error => toast.error(error.message),
  });

  const removeAccount = trpc.profile.deleteAccount.useMutation({
    onSuccess: () => {
      utils.auth.me.setData(undefined, null);
      window.location.href = "/";
    },
    onError: error => toast.error(error.message),
  });

  const counts = data?.counts;
  const name = user?.displayName ?? user?.name ?? "Cinéfilo";

  return (
    <div className="container space-y-6 pt-6">
      <PageHeader eyebrow="Sua conta" title="Perfil" />

      <section className="relative overflow-hidden rounded-2xl border border-border bg-card/50 p-5">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,var(--amber-soft),transparent_60%)]" />
        <div className="relative flex items-start gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-amber/15 text-lg font-semibold text-amber">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              name.slice(0, 2).toUpperCase()
            )}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display truncate text-xl">{name}</h2>
            <p className="truncate text-xs text-muted-foreground">{user?.email ?? "Conta Manus"}</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/80">
              {user?.bio || "Sem bio por enquanto — uma frase sobre o seu gosto de cinema cairia bem."}
            </p>
          </div>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => setEditOpen(true)}>
            <Pencil size={13} /> Editar
          </Button>
        </div>

        <div className="relative mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          <MiniStat label="Títulos" value={counts?.titles ?? 0} />
          <MiniStat label="Filmes" value={counts?.movies ?? 0} />
          <MiniStat label="Séries" value={counts?.series ?? 0} />
          <MiniStat label="Episódios" value={counts?.episodes ?? 0} />
          <MiniStat label="Diário" value={counts?.entries ?? 0} />
          <MiniStat label="Listas" value={counts?.lists ?? 0} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Aparência
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(theme => {
            const active = mode === theme.value;
            return (
              <button
                key={theme.value}
                type="button"
                onClick={() => setMode(theme.value)}
                className={cn(
                  "relative flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition",
                  active
                    ? "border-amber/60 bg-amber/10"
                    : "border-border bg-card/40 hover:border-amber/30"
                )}>
                <theme.icon size={16} className={active ? "text-amber" : "text-muted-foreground"} />
                <span className="text-sm font-medium">{theme.label}</span>
                <span className="text-[11px] text-muted-foreground">{theme.hint}</span>
                {active && (
                  <Check size={13} className="absolute right-2 top-2 text-amber" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Privacidade
        </h2>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card/40 px-4 py-3">
          <div>
            <p className="text-sm font-medium">Perfil público</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Permite que outras pessoas vejam suas listas marcadas como públicas.
            </p>
          </div>
          <Switch
            checked={user?.isPublic ?? false}
            onCheckedChange={value =>
              update.mutate({
                isPublic: value,
                displayName: user?.displayName ?? null,
                avatarUrl: user?.avatarUrl ?? null,
                bio: user?.bio ?? null,
              })
            }
          />
        </div>
      </section>

      <section className="grid gap-2 sm:grid-cols-2">
        <Link
          href="/lists"
          className="flex items-center gap-3 rounded-xl border border-border bg-card/40 px-4 py-3 transition hover:border-amber/30">
          <Sparkles size={17} className="text-amber" />
          <div className="flex-1">
            <p className="text-sm font-medium">Minhas listas</p>
            <p className="text-xs text-muted-foreground">{counts?.lists ?? 0} listas criadas</p>
          </div>
        </Link>
        <Link
          href="/library"
          className="flex items-center gap-3 rounded-xl border border-border bg-card/40 px-4 py-3 transition hover:border-amber/30">
          <BookMarked size={17} className="text-amber" />
          <div className="flex-1">
            <p className="text-sm font-medium">Minha biblioteca</p>
            <p className="text-xs text-muted-foreground">{counts?.watched ?? 0} títulos assistidos</p>
          </div>
        </Link>
      </section>

      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Conta
        </h2>
        <div className="rounded-xl border border-border bg-card/40">
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-accent/50">
            <LogOut size={16} className="text-muted-foreground" />
            Sair da conta
          </button>
          <div className="perforation mx-4" />
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-rosewood transition hover:bg-rosewood/5">
            <Trash2 size={16} />
            Excluir conta e dados
          </button>
        </div>
        <p className="px-1 pt-2 text-[11px] leading-relaxed text-muted-foreground/70">
          Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
        </p>
      </section>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Editar perfil</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="displayName">Nome de exibição</Label>
              <Input
                id="displayName"
                value={displayName}
                maxLength={80}
                onChange={event => setDisplayName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="avatarUrl">Foto de perfil (URL)</Label>
              <Input
                id="avatarUrl"
                value={avatarUrl}
                placeholder="https://…"
                maxLength={1024}
                onChange={event => setAvatarUrl(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                rows={3}
                maxLength={600}
                placeholder="Cinéfilo de plantão, fã de ficção científica dos anos 70…"
                onChange={event => setBio(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              disabled={update.isPending}
              onClick={() =>
                update.mutate({
                  displayName: displayName.trim() || null,
                  avatarUrl: avatarUrl.trim() || null,
                  bio: bio.trim() || null,
                })
              }>
              {update.isPending && <Loader2 size={14} className="animate-spin" />}
              Salvar perfil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir a conta e todos os dados?</AlertDialogTitle>
            <AlertDialogDescription>
              Biblioteca, diário, notas, progresso de séries e listas serão apagados
              permanentemente. Não há como desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter minha conta</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => removeAccount.mutate()}>
              Excluir tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <footer className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
        <Link href="/privacidade" className="transition hover:text-foreground">
          Política de privacidade
        </Link>
        <Link href="/termos" className="transition hover:text-foreground">
          Termos de serviço
        </Link>
      </footer>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-background/40 px-2.5 py-2">
      <p className="font-display text-lg leading-none">{value}</p>
      <p className="mt-0.5 text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}
