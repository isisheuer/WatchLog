import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StarsInput } from "@/components/Stars";
import { ratingToStars, starsToRating } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { useRefresh } from "@/lib/useRefresh";

export function RatingEditor({
  titleId,
  rating,
  review,
  hasItem,
}: {
  titleId: number;
  rating: number | null | undefined;
  review: string | null | undefined;
  hasItem: boolean;
}) {
  const refresh = useRefresh();
  const [stars, setStars] = useState(ratingToStars(rating));
  const [text, setText] = useState(review ?? "");

  useEffect(() => {
    setStars(ratingToStars(rating));
    setText(review ?? "");
  }, [rating, review]);

  const upsert = trpc.library.upsert.useMutation({
    onSuccess: () => {
      refresh();
      toast.success("Sua avaliação foi salva.");
    },
    onError: error => toast.error(error.message),
  });

  const dirty =
    starsToRating(stars) !== (rating ?? 0) || (text.trim() || "") !== (review ?? "");

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
      <div>
        <h3 className="font-display text-lg">Sua avaliação</h3>
        <p className="text-xs text-muted-foreground">
          Pessoal e independente da nota do TMDB.
        </p>
      </div>

      <StarsInput value={stars} onChange={setStars} size={30} />

      <Textarea
        value={text}
        onChange={event => setText(event.target.value)}
        placeholder="Uma resenha curta, uma frase que resume o que você sentiu…"
        rows={4}
        maxLength={8000}
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted-foreground">
          {stars > 0 ? `${stars.toFixed(1).replace(".", ",")} de 5 estrelas` : "Sem nota"}
        </p>
        <Button
          type="button"
          size="sm"
          disabled={!dirty || upsert.isPending}
          onClick={() =>
            upsert.mutate({
              titleId,
              rating: stars > 0 ? starsToRating(stars) : null,
              review: text.trim() || null,
              ...(hasItem ? {} : { status: "watched" as const }),
            })
          }>
          {upsert.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Salvar
        </Button>
      </div>
    </div>
  );
}
