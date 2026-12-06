import { LogoMark, Wordmark } from "@/components/Logo";

export function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background">
      <LogoMark className="h-12 w-12 animate-pulse text-amber" />
      <Wordmark className="text-2xl" />
      <p className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
        preparando a sessão
      </p>
    </div>
  );
}
