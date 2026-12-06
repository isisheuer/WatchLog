import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setMode } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(theme === "dark" ? "light" : "dark")}
      aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-card/60 text-muted-foreground transition hover:text-foreground hover:border-amber/40",
        className
      )}>
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
