import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type StarsProps = {
  value: number; // 0–5, meias estrelas
  size?: number;
  className?: string;
  showValue?: boolean;
};

export function Stars({ value, size = 14, className, showValue = false }: StarsProps) {
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`${value.toFixed(1).replace(".", ",")} de 5 estrelas`}>
      <span className="inline-flex" style={{ gap: size * 0.12 }}>
        {Array.from({ length: 5 }).map((_, index) => {
          const fill = Math.max(0, Math.min(1, value - index));
          return (
            <span
              key={index}
              className="relative inline-block text-muted-foreground/35"
              style={{ width: size, height: size }}>
              <Star size={size} strokeWidth={1.6} className="absolute inset-0" />
              <span
                className="absolute inset-0 overflow-hidden text-amber"
                style={{ width: `${fill * 100}%` }}>
                <Star size={size} strokeWidth={1.6} fill="currentColor" />
              </span>
            </span>
          );
        })}
      </span>
      {showValue && value > 0 && (
        <span className="text-xs font-medium text-muted-foreground">
          {value.toFixed(1).replace(".", ",")}
        </span>
      )}
    </span>
  );
}

type StarsInputProps = {
  value: number; // 0–5 em passos de 0,5
  onChange: (value: number) => void;
  size?: number;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
};

export function StarsInput({
  value,
  onChange,
  size = 30,
  disabled,
  allowClear = true,
  className,
}: StarsInputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const preview = hover ?? value;

  return (
    <div
      className={cn("inline-flex items-center gap-1", className)}
      role="radiogroup"
      aria-label="Sua nota">
      {Array.from({ length: 5 }).map((_, index) => {
        const fill = Math.max(0, Math.min(1, preview - index));
        return (
          <span key={index} className="relative inline-block" style={{ width: size, height: size }}>
            <Star
              size={size}
              strokeWidth={1.4}
              className="absolute inset-0 text-muted-foreground/40"
            />
            <span
              className="pointer-events-none absolute inset-0 overflow-hidden text-amber"
              style={{ width: `${fill * 100}%` }}>
              <Star size={size} strokeWidth={1.4} fill="currentColor" />
            </span>
            {[0, 1].map(half => (
              <button
                key={half}
                type="button"
                disabled={disabled}
                role="radio"
                aria-checked={value === index + half / 2 + 0.5}
                aria-label={`${(index + half / 2 + 0.5).toString().replace(".", ",")} estrelas`}
                className="absolute top-0 h-full w-1/2"
                style={{ left: `${half * 50}%` }}
                onMouseEnter={() => setHover(index + half / 2 + 0.5)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(index + half / 2 + 0.5)}
                onBlur={() => setHover(null)}
                onClick={() => {
                  const next = index + half / 2 + 0.5;
                  if (allowClear && value === next) {
                    onChange(0);
                  } else {
                    onChange(next);
                  }
                }}
              />
            ))}
          </span>
        );
      })}
      <span className="ml-2 min-w-[3.2rem] text-sm font-medium text-muted-foreground">
        {preview > 0 ? preview.toFixed(1).replace(".", ",") : "Sem nota"}
      </span>
    </div>
  );
}
