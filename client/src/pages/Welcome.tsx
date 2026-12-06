import React, { useState } from "react";
import { BookMarked, ChartLine, ListChecks, Loader2, LogIn, PlaySquare } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { startLogin } from "@/const";

const FEATURES = [
  {
    icon: BookMarked,
    title: "Biblioteca visual",
    text: "Pôsteres, filtros por gênero, nota e status. Tudo importado do TMDB sem digitar nada.",
  },
  {
    icon: ListChecks,
    title: "Séries episódio a episódio",
    text: "Marque um episódio, uma temporada inteira e veja o progresso subir sozinho.",
  },
  {
    icon: ChartLine,
    title: "Seus números",
    text: "Horas assistidas, gêneros favoritos, diretores que você mais viu e evolução por ano.",
  },
];

export default function Welcome() {
  const [loggingIn, setLoggingIn] = useState(false);

  const handleLogin = () => {
    setLoggingIn(true);
    try {
      startLogin();
    } catch {
      setLoggingIn(false);
    }
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_15%_-10%,var(--amber-soft),transparent_55%)]" />
      <div className="grain pointer-events-none absolute inset-0" />

      <header className="safe-top relative z-10">
        <div className="container flex h-16 items-center justify-between">
          <span className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-8 text-amber" />
            <Wordmark className="text-xl" />
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 container grid min-h-[calc(100dvh-4rem)] items-center gap-12 pb-16 pt-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-20">
        <section className="max-w-xl">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber" />
            Caderno de cinema
          </p>
          <h1 className="font-display mt-4 text-balance text-[2.6rem] font-medium leading-[1.05] tracking-tight sm:text-6xl">
            Sua próxima sessão começa aqui.
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            O WatchLog guarda o que você assistiu, o que quer ver e onde parou naquela série.
            Pesquise um título, importe capa, elenco e episódios do TMDB e registre cada
            experiência — do cinema em casa à maratona de domingo.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleLogin}
              disabled={loggingIn}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/10 transition hover:brightness-105 active:scale-[0.99] disabled:opacity-70">
              {loggingIn ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <LogIn size={16} strokeWidth={2.2} />
              )}
              {loggingIn ? "Abrindo login…" : "Entrar com Manus"}
            </button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Seus dados ficam na sua conta e sincronizam
              <br className="hidden sm:block" /> entre iPhone e iPad.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            {FEATURES.map(feature => (
              <div key={feature.title} className="space-y-2">
                <feature.icon size={18} className="text-amber" strokeWidth={1.8} />
                <h2 className="text-sm font-semibold">{feature.title}</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="relative hidden justify-self-end lg:block" aria-hidden="true">
          <Ticket />
        </section>
      </main>

      <footer className="relative z-10 container pb-8 text-[11px] text-muted-foreground/70">
        Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
      </footer>
    </div>
  );
}

function Ticket() {
  return (
    <div className="relative w-[380px] rotate-[-2deg]">
      <div className="absolute -inset-6 rounded-[2rem] bg-amber/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-[1.6rem] border border-amber/25 bg-gradient-to-b from-card to-background shadow-2xl shadow-black/40">
        <div className="flex items-center justify-between border-b border-dashed border-border px-7 py-4">
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            Admit one
          </span>
          <PlaySquare size={16} className="text-amber" />
        </div>

        <div className="px-7 py-8">
          <p className="font-display text-5xl leading-none text-foreground">Watch</p>
          <p className="font-display -mt-1 text-5xl leading-none text-amber">Log.</p>
          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
            Sessão permanente · poltrona 01 · sem horário para terminar
          </p>
        </div>

        <div className="relative border-t border-dashed border-border px-7 py-5">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-background" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-background" />
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Data</p>
              <p className="font-display text-lg">Hoje</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Sala</p>
              <p className="font-display text-lg">Sua</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Filme</p>
              <p className="font-display text-lg">?</p>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-1.5 bg-amber/10 px-7 py-3">
          {Array.from({ length: 26 }).map((_, index) => (
            <span key={index} className="h-2 w-1 rounded-[1px] bg-amber/50" />
          ))}
        </div>
      </div>
    </div>
  );
}
