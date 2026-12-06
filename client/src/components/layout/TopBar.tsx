import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { Search } from "lucide-react";
import { Wordmark } from "@/components/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuth } from "@/_core/hooks/useAuth";

export function TopBar() {
  const [, navigate] = useLocation();
  const [term, setTerm] = useState("");
  const { user } = useAuth();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : "/search");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="safe-top">
        <div className="container flex h-14 items-center gap-3">
          <Link href="/" className="lg:hidden">
            <Wordmark className="text-lg" />
          </Link>

          <form onSubmit={submit} className="ml-auto hidden w-full max-w-xs md:block lg:max-w-sm">
            <label className="group flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3.5 py-2 transition focus-within:border-amber/50">
              <Search size={15} className="text-muted-foreground" />
              <input
                value={term}
                onChange={event => setTerm(event.target.value)}
                placeholder="Buscar filme ou série"
                aria-label="Buscar filme ou série"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/80"
              />
            </label>
          </form>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Link
              href="/search"
              aria-label="Buscar"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-card/60 text-muted-foreground transition hover:text-foreground md:hidden">
              <Search size={16} />
            </Link>
            <ThemeToggle />
            <Link
              href="/profile"
              aria-label="Abrir perfil"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-amber/15 text-[11px] font-semibold text-amber">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                (user?.displayName ?? user?.name ?? "W").slice(0, 2).toUpperCase()
              )}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
