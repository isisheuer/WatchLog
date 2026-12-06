import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/Logo";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => robots.remove();
  }, []);

  return (
    <div className="container flex min-h-[65dvh] flex-col items-center justify-center text-center">
      <LogoMark className="h-14 w-14 text-amber" />
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber">
        Erro 404
      </p>
      <h1 className="font-display mt-2 text-balance text-3xl font-medium tracking-tight sm:text-4xl">
        Esta cena não existe.
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        O endereço pode estar errado ou o título saiu do catálogo. Volte ao início e continue de
        onde parou.
      </p>
      <Button
        className="mt-6 rounded-full"
        onClick={() => setLocation("/")}>
        <ArrowLeft size={15} /> Voltar ao início
      </Button>
      <Link href="/search" className="mt-3 text-xs text-muted-foreground underline-offset-4 hover:text-amber hover:underline">
        Ou buscar um título
      </Link>
    </div>
  );
}
