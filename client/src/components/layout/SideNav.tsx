import { Link, useLocation } from "wouter";
import {
  BarChart3,
  BookMarked,
  Compass,
  LogOut,
  NotebookPen,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { LogoLockup } from "@/components/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuth } from "@/_core/hooks/useAuth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Compass },
  { href: "/library", label: "Biblioteca", icon: BookMarked },
  { href: "/diary", label: "Diário", icon: NotebookPen },
  { href: "/stats", label: "Estatísticas", icon: BarChart3 },
  { href: "/lists", label: "Listas", icon: Sparkles },
  { href: "/profile", label: "Perfil", icon: Settings },
];

export function SideNav() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-border/70 bg-sidebar/80 px-4 pb-5 pt-6 backdrop-blur-xl lg:flex">
      <Link href="/" className="px-2">
        <LogoLockup />
      </Link>

      <nav className="mt-8 space-y-1">
        {NAV_ITEMS.map(item => {
          const active =
            item.href === "/" ? location === "/" : location.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition",
                active
                  ? "bg-amber/10 font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              )}>
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-amber" />
              )}
              <item.icon
                size={17}
                strokeWidth={active ? 2.2 : 1.7}
                className={active ? "text-amber" : undefined}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/search"
        className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105">
        <Plus size={16} strokeWidth={2.4} />
        Adicionar título
      </Link>

      <div className="mt-auto space-y-3">
        <div className="perforation" />
        <div className="flex items-center gap-3 px-1">
          <Link
            href="/profile"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 transition hover:bg-accent/50">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber/15 text-xs font-semibold text-amber">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                (user?.displayName ?? user?.name ?? "W").slice(0, 2).toUpperCase()
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {user?.displayName ?? user?.name ?? "Cinéfilo"}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">
                {user?.email ?? "Conta Manus"}
              </span>
            </span>
          </Link>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sair da conta"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground">
            <LogOut size={16} />
          </button>
        </div>
        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground/70">
          Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
        </p>
      </div>
    </aside>
  );
}
