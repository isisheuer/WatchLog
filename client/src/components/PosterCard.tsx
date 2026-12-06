import type { ReactNode } from "react";
import { Link } from "wouter";
import { Film, Star } from "lucide-react";
import { posterUrl, type LibraryStatus, type MediaType } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusPill } from "./StatusPill";

export type PosterTitle = {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  year?: number | null;
};

type PosterCardProps = {
  title: PosterTitle;
  rating?: number | null; // estrelas 0–5
  status?: LibraryStatus;
  progress?: number;
  meta?: string;
  className?: string;
  showMeta?: boolean;
  overlay?: ReactNode;
  eager?: boolean;
};

export function PosterCard({
  title,
  rating,
  status,
  progress,
  meta,
  className,
  showMeta = true,
  overlay,
  eager = false,
}: PosterCardProps) {
  const src = posterUrl(title.posterPath);
  const href = `/title/${title.mediaType}/${title.tmdbId}`;
  const metaText = meta ?? [title.year ?? undefined, title.mediaType === "tv" ? "Série" : "Filme"].filter(Boolean).join(" · ");

  return (
    <Link href={href} className={cn("group block focus-visible:outline-none", className)}>
      <div className="relative overflow-hidden rounded-xl bg-muted ring-1 ring-black/5 transition duration-300 group-hover:ring-amber/40 dark:ring-white/10">
        <div className="aspect-[2/3] w-full">
          {src ? (
            <img
              src={src}
              alt={`Pôster de ${title.title}`}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-muted to-secondary text-muted-foreground">
              <Film size={26} strokeWidth={1.4} />
              <span className="px-3 text-center text-[11px] leading-tight">{title.title}</span>
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent opacity-80" />

        {status && (
          <div className="absolute left-2 top-2">
            <StatusPill status={status} className="bg-black/55 backdrop-blur-md" />
          </div>
        )}

        {typeof rating === "number" && rating > 0 && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-amber backdrop-blur-md">
            <Star size={11} fill="currentColor" strokeWidth={0} />
            {rating.toFixed(1).replace(".", ",")}
          </div>
        )}

        {typeof progress === "number" && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
            <div className="h-full bg-sea" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        )}

        {overlay}
      </div>

      {showMeta && (
        <div className="mt-2 space-y-0.5 px-0.5">
          <p className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground/95">
            {title.title}
          </p>
          <p className="text-[11px] text-muted-foreground">{metaText}</p>
        </div>
      )}
    </Link>
  );
}

export function PosterGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
        className
      )}>
      {children}
    </div>
  );
}

export function PosterRow({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-lg font-medium tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>
        {action}
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-8">
        {children}
      </div>
    </section>
  );
}
