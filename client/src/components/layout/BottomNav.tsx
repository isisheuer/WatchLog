import { Link, useLocation } from "wouter";
import { BarChart3, BookMarked, Compass, NotebookPen, User } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Início", icon: Compass },
  { href: "/library", label: "Biblioteca", icon: BookMarked },
  { href: "/diary", label: "Diário", icon: NotebookPen },
  { href: "/stats", label: "Números", icon: BarChart3 },
  { href: "/profile", label: "Perfil", icon: User },
];

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/85 px-2 pt-1.5 backdrop-blur-xl lg:hidden"
      aria-label="Navegação principal">
      <div className="mx-auto flex max-w-lg items-stretch justify-between">
        {ITEMS.map(item => {
          const active = item.href === "/" ? location === "/" : location.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-1 rounded-lg px-1 pb-1 pt-1.5 text-[10px] transition",
                active ? "text-amber" : "text-muted-foreground"
              )}>
              <item.icon size={21} strokeWidth={active ? 2.2 : 1.7} />
              <span className={cn("leading-none", active && "font-semibold")}>{item.label}</span>
              {active && <span className="absolute -top-[7px] h-[3px] w-6 rounded-full bg-amber" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
