"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useMemo } from "react";
import { SurfaceBadge } from "@/components/cards/SurfaceBadge";
import { EmptyState } from "@/components/EmptyState";
import { FilterMenu, FilterReset, FilterSearch, FilterSummary } from "@/components/filters";
import { useQueryValue } from "@/components/filters/useQueryValue";
import { useTablePage } from "@/components/filters/useTablePage";
import { searchKey } from "@/lib/data/search";
import { getTournamentDetailPath, getTournamentMatchDetailPath } from "@/lib/routes";
import type { EditionSummary } from "@/lib/tournaments/result-facts";

export function EditionArchive({ editions }: { editions: EditionSummary[] }) {
  const seasons = useMemo(() => {
    const counts = new Map<string, number>();
    for (const edition of editions) counts.set(edition.year, (counts.get(edition.year) ?? 0) + 1);
    return Array.from(counts, ([value, count]) => ({ value, label: `${value} (${count})` }));
  }, [editions]);
  const courts = useMemo(() => Array.from(new Set(editions.map(row => row.surface).filter(Boolean))).sort(), [editions]);
  const [query, setQuery] = useQueryValue<string>("q", "", undefined, true);
  const [surface, setSurface] = useQueryValue<string>("surface", "all", ["all", ...courts], true);
  const [requestedYear, setYear] = useQueryValue<string>("year", "all", undefined, true);
  const year = /^[1-9]\d{3}$/.test(requestedYear) ? requestedYear : "all";
  const unavailable = year !== "all" && !seasons.some(item => item.value === year);
  const needle = searchKey(query);
  const filtered = editions.filter(row =>
    (year === "all" || row.year === year) && (surface === "all" || row.surface === surface) &&
    (!needle || searchKey([row.name, row.location, row.id, row.code, row.final?.winner, row.final?.opponent].join(" ")).includes(needle))
  );
  const { items, controls, range } = useTablePage(filtered, "archive-table", "Edition pages");

  function reset() {
    setQuery("");
    setSurface("all");
    setYear("all");
  }

  return (
    <>
      <section className="atp-filter-panel grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1fr)_12rem_10rem_auto] lg:items-end">
        <FilterSearch label="Tournament or finalist" placeholder="Search event, city or player" value={query} onChange={setQuery} />
        <FilterMenu label="Season" value={year} onChange={setYear}
          options={[{ value: "all", label: "All seasons" }, ...(unavailable ? [{ value: year, label: year + " (0)" }] : []), ...seasons]} />
        <FilterMenu label="Surface" value={surface} onChange={setSurface}
          options={[{ value: "all", label: "All surfaces" }, ...courts.map(value => ({ value, label: value }))]} />
        <FilterReset onClick={reset} />
      </section>
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <FilterSummary>Showing <strong className="text-slate-950">{range}</strong> editions</FilterSummary>
        <span>{editions.length} editions across {seasons.length} published seasons</span>
      </div>
      {!items.length ? (
        <EmptyState title={unavailable ? "No editions published for " + year : editions.length ? "No matching editions" : "No results published yet"}
          description={editions.length ? "Clear the filters or try another season, player or event." : "Check the season calendar for upcoming events."} />
      ) : (
        <div className="atp-table-shell">
          <div id="archive-table" className="scroll-mt-24" tabIndex={0} role="region" aria-label="Tournament editions">
            <div className="hidden grid-cols-[4rem_1.4fr_0.55fr_1.5fr_1fr] gap-3 border-b border-slate-950/10 bg-white/40 px-5 py-3 text-xs font-semibold tracking-wide text-slate-600 lg:grid" aria-hidden="true">
              <span>Season</span><span>Tournament</span><span>Surface</span><span>Final winner / Opponent</span><span>Score</span>
            </div>
            <ul className="divide-y divide-slate-950/[0.07]">
              {items.map(row => (
                <li key={row.slug} className="grid items-center gap-2 px-4 py-4 text-sm hover:bg-lime-50/50 lg:grid-cols-[4rem_1.4fr_0.55fr_1.5fr_1fr] lg:gap-3 lg:px-5">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-950 px-2 py-1 text-xs font-semibold tabular-nums text-white">{row.year}</span>
                    <span className="lg:hidden"><SurfaceBadge surface={row.surface} /></span>
                  </div>
                  <div className="min-w-0">
                    <Link prefetch={false} href={getTournamentDetailPath(row.slug)} className="atp-table-link font-semibold">
                      {row.name}<span className="sr-only"> {row.year}</span>
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">{row.count} results{row.code ? ` · Event ${row.code}` : ""}</p>
                  </div>
                  <div className="hidden lg:block"><SurfaceBadge surface={row.surface} /></div>
                  {row.final ? <>
                    <div className="flex flex-wrap gap-x-1 text-slate-600 lg:block">
                      <span className="font-semibold text-slate-950"><span className="sr-only">Final winner </span>{row.final.winner}</span>
                      <span className="block">vs {row.final.opponent}</span>
                    </div>
                    <div className="text-sm font-medium tabular-nums text-slate-700">
                      {row.final.matchId ? (
                        <Link className="atp-table-link inline-flex min-h-9 items-center gap-1" prefetch={false}
                          aria-label={`Open ${row.name} ${row.year} final, ${row.final.score}`}
                          href={getTournamentMatchDetailPath(row.slug, row.final.matchId)}>
                          {row.final.score || "Match details"} <ArrowUpRight aria-hidden size={14} className="shrink-0" />
                        </Link>
                      ) : row.final.score || "Score unavailable"}
                    </div>
                  </> : <p className="text-sm text-slate-600 lg:col-span-2">No single final recorded</p>}
                </li>
              ))}
            </ul>
          </div>
          {controls}
        </div>
      )}
      <p className="text-sm leading-6 text-slate-600">
        Counts include qualifying and walkovers. Finals refer to the recorded singles match, including singles rubbers in team events.
        Only editions with results appear here.
      </p>
    </>
  );
}
