import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-8 w-8", className)}
      aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="currentColor" opacity="0.14" />
      <rect x="6" y="8" width="4" height="24" rx="2" fill="currentColor" />
      <rect x="30" y="8" width="4" height="24" rx="2" fill="currentColor" />
      <circle cx="8" cy="12" r="1" fill="var(--background)" />
      <circle cx="8" cy="20" r="1" fill="var(--background)" />
      <circle cx="8" cy="28" r="1" fill="var(--background)" />
      <circle cx="32" cy="12" r="1" fill="var(--background)" />
      <circle cx="32" cy="20" r="1" fill="var(--background)" />
      <circle cx="32" cy="28" r="1" fill="var(--background)" />
      <path d="M15 14.5L26 20L15 25.5V14.5Z" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display inline-flex items-baseline gap-[1px]", className)}>
      <span className="font-semibold tracking-tight">WatchLog</span>
      <span className="text-amber">.</span>
    </span>
  );
}

export function LogoLockup({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-8 w-8 text-amber" />
      <Wordmark className="text-xl" />
    </span>
  );
}
