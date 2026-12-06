import { useState } from "react";
import { Link } from "wouter";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Clock3, Film, PlayCircle, Tv } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PosterCard } from "@/components/PosterCard";
import { Stars } from "@/components/Stars";
import { Button } from "@/components/ui/button";
import { formatHours } from "@/lib/format";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export default function Stats() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const { data, isLoading } = trpc.stats.overview.useQuery({ year });
  const years = Array.from({ length: 6 }, (_, index) => currentYear - index);

  const totals = data?.totals;
  const hasData = (totals?.movies ?? 0) + (totals?.series ?? 0) > 0 || (totals?.entries ?? 0) > 0;

  return (
    <div className="container space-y-8 pt-6">
      <PageHeader
        eyebrow="Seus números"
        title="Estatísticas"
        description="O retrato do seu consumo de cinema — calculado apenas com registros válidos, sem contar o mesmo título duas vezes."
        actions={
          <select
            value={year}
            onChange={event => setYear(Number(event.target.value))}
            aria-label="Ano das estatísticas"
            className="h-9 rounded-full border border-border bg-card/60 px-3 text-xs">
            {years.map(value => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        }
      />

      {isLoading && <p className="text-sm text-muted-foreground">Calculando…</p>}

      {!isLoading && !hasData && (
        <EmptyState
          icon={BarChart3}
          title="Ainda não há números"
          description="Assim que você marcar filmes como assistidos e registrar episódios, seus gráficos aparecem aqui."
          action={
            <Button asChild className="rounded-full">
              <Link href="/search">Adicionar um título</Link>
            </Button>
          }
        />
      )}

      {totals && hasData && (
        <>
          <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <BigStat label="Filmes assistidos" value={totals.movies} icon={Film} />
            <BigStat label="Séries assistidas" value={totals.series} icon={Tv} />
            <BigStat label="Episódios" value={totals.episodes} icon={PlayCircle} />
            <BigStat label="Horas de tela" value={formatHours(totals.hours)} icon={Clock3} />
          </section>

          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <SmallStat
              label="Média das notas"
              value={
                totals.avgRating !== null
                  ? `${totals.avgRating.toFixed(1).replace(".", ",")}/5`
                  : "—"
              }
              hint={`${totals.ratedTitles} títulos avaliados`}
            />
            <SmallStat label="Favoritos" value={String(totals.favorites)} hint="marcados" />
            <SmallStat label="Abandonados" value={String(totals.dropped)} hint="sem culpa" />
            <SmallStat
              label={`Registros em ${year}`}
              value={String(totals.thisYearEntries)}
              hint={`${totals.entries} no total`}
            />
          </section>

          <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <div>
                <h2 className="font-display text-lg">Evolução mensal</h2>
                <p className="text-xs text-muted-foreground">
                  Registros no diário em {year}.
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                pico: {Math.max(...data.monthly.map(item => item.entries))}
              </p>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tickFormatter={(value: number) => MONTHS[value - 1]}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--amber-soft)" }}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 10,
                      fontSize: 12,
                      color: "var(--popover-foreground)",
                    }}
                    labelFormatter={(value: number) => `Mês ${value}`}
                    formatter={(value: number) => [`${value} registros`, ""]}
                  />
                  <Bar dataKey="entries" fill="var(--amber)" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
              <h2 className="font-display text-lg">Gêneros mais vistos</h2>
              <p className="text-xs text-muted-foreground">
                Entre o que você assistiu e está assistindo.
              </p>
              <div className="mt-4 space-y-3">
                {data.genres.length === 0 && (
                  <p className="text-sm text-muted-foreground">Sem gêneros ainda.</p>
                )}
                {data.genres.map(genre => {
                  const max = data.genres[0]?.count ?? 1;
                  return (
                    <div key={genre.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{genre.name}</span>
                        <span className="text-muted-foreground">{genre.count}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-amber"
                          style={{ width: `${(genre.count / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
              <h2 className="font-display text-lg">Quem você mais acompanha</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Direção
                  </p>
                  <ul className="mt-2 space-y-2">
                    {data.directors.length === 0 && (
                      <li className="text-xs text-muted-foreground">Sem dados.</li>
                    )}
                    {data.directors.slice(0, 6).map(person => (
                      <li key={person.name} className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate">{person.name}</span>
                        <span className="text-muted-foreground">{person.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Elenco
                  </p>
                  <ul className="mt-2 space-y-2">
                    {data.actors.length === 0 && (
                      <li className="text-xs text-muted-foreground">Sem dados.</li>
                    )}
                    {data.actors.slice(0, 6).map(person => (
                      <li key={person.name} className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate">{person.name}</span>
                        <span className="text-muted-foreground">{person.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>

          {data.byYear.length > 0 && (
            <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
              <h2 className="font-display text-lg">Comparação entre anos</h2>
              <p className="text-xs text-muted-foreground">
                Registros, títulos distintos e nota média de cada ano.
              </p>
              <div className="mt-4 space-y-2.5">
                {data.byYear.map(item => {
                  const max = Math.max(...data.byYear.map(row => row.entries));
                  return (
                    <div key={item.year} className="flex items-center gap-3">
                      <span className="font-display w-12 text-sm">{item.year}</span>
                      <div className="h-6 flex-1 overflow-hidden rounded-md bg-muted">
                        <div
                          className={cn(
                            "flex h-full items-center justify-end rounded-md bg-amber/70 px-2 text-[10px] font-semibold text-black",
                            item.year === year && "bg-amber"
                          )}
                          style={{ width: `${Math.max((item.entries / max) * 100, 8)}%` }}>
                          {item.entries}
                        </div>
                      </div>
                      <span className="w-24 text-right text-[11px] text-muted-foreground">
                        {item.titles} títulos
                        {item.avgRating ? ` · ${item.avgRating.toFixed(1).replace(".", ",")}★` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {data.topRated.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg">Suas melhores notas</h2>
              <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {data.topRated.map(item => (
                  <div key={item.title.id} className="space-y-1">
                    <PosterCard title={item.title} rating={item.rating} showMeta={false} />
                    <p className="truncate text-[13px] font-medium">{item.title.title}</p>
                    <Stars value={item.rating} size={11} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function BigStat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  icon: typeof Film;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card/60 p-4">
      <Icon size={16} className="text-amber" strokeWidth={1.8} />
      <p className="font-display mt-3 text-3xl leading-none tracking-tight sm:text-4xl">{value}</p>
      <p className="mt-1.5 text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function SmallStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/40 px-3.5 py-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-display mt-0.5 text-xl leading-none">{value}</p>
      <p className="mt-1 text-[10px] text-muted-foreground/80">{hint}</p>
    </div>
  );
}
