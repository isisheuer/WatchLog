import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "wouter";
import { Plus } from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { SideNav } from "@/components/layout/SideNav";
import { TopBar } from "@/components/layout/TopBar";
import { useAuth } from "@/_core/hooks/useAuth";
import { useTheme, type ThemeMode } from "@/contexts/ThemeContext";
import { trpc } from "@/lib/trpc";

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { mode, setMode } = useTheme();
  const setTheme = trpc.profile.setTheme.useMutation();
  const appliedServerTheme = useRef(false);
  const lastPersisted = useRef<ThemeMode | null>(null);

  // O tema salvo no perfil é a fonte da verdade ao entrar em um novo aparelho.
  useEffect(() => {
    if (!user || appliedServerTheme.current) return;
    const stored = user.theme as ThemeMode | undefined;
    if (stored) setMode(stored);
    appliedServerTheme.current = true;
  }, [user, setMode]);

  // Mudanças feitas na interface são sincronizadas entre iPhone e iPad.
  useEffect(() => {
    if (!user) return;
    if (lastPersisted.current === null) {
      lastPersisted.current = mode;
      return;
    }
    if (lastPersisted.current === mode) return;
    lastPersisted.current = mode;
    if (user.theme !== mode) setTheme.mutate({ theme: mode });
  }, [mode, user, setTheme]);

  return (
    <div className="min-h-dvh bg-background">
      <SideNav />
      <div className="lg:pl-[248px]">
        <TopBar />
        <main className="pb-24 lg:pb-12">{children}</main>
        <footer className="container hidden pb-8 pt-4 text-[11px] leading-relaxed text-muted-foreground/70 lg:block">
          <div className="perforation mb-4" />
          <p>
            Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
            Pôsteres, sinopses e episódios pertencem aos seus respectivos detentores.
          </p>
          <p className="mt-2 flex gap-3">
            <Link href="/privacidade" className="transition hover:text-foreground">
              Política de privacidade
            </Link>
            <Link href="/termos" className="transition hover:text-foreground">
              Termos de serviço
            </Link>
          </p>
        </footer>
      </div>
      <BottomNav />

      <Link
        href="/search"
        aria-label="Adicionar um título"
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/25 transition active:scale-95 lg:hidden">
        <Plus size={22} strokeWidth={2.4} />
      </Link>
    </div>
  );
}
