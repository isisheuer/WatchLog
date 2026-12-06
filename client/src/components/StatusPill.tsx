import { Bookmark, Check, Clock3, Play, X } from "lucide-react";
import { STATUS_SHORT, type LibraryStatus } from "@/lib/format";
import { cn } from "@/lib/utils";

const STYLES: Record<
  LibraryStatus,
  { className: string; icon: typeof Check }
> = {
  watched: { className: "bg-amber/15 text-amber border-amber/25", icon: Check },
  watchlist: { className: "bg-slate-blue/15 text-slate-blue border-slate-blue/25", icon: Bookmark },
  watching: { className: "bg-sea/15 text-sea border-sea/25", icon: Play },
  dropped: { className: "bg-rosewood/15 text-rosewood border-rosewood/25", icon: X },
};

export function StatusPill({
  status,
  className,
  showIcon = true,
}: {
  status: LibraryStatus;
  className?: string;
  showIcon?: boolean;
}) {
  const style = STYLES[status];
  const Icon = status === "watched" ? Check : status === "watchlist" ? Clock3 : style.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide",
        style.className,
        className
      )}>
      {showIcon && <Icon size={12} strokeWidth={2.2} />}
      {STATUS_SHORT[status]}
    </span>
  );
}

export function statusTone(status: LibraryStatus): string {
  switch (status) {
    case "watched":
      return "text-amber";
    case "watching":
      return "text-sea";
    case "dropped":
      return "text-rosewood";
    default:
      return "text-slate-blue";
  }
}
