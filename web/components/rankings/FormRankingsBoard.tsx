"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { MetricCard } from "@/components/cards/MetricCard";
import { FilterMenu, FilterReset, FilterSummary } from "@/components/filters";
import { useQueryValue } from "@/components/filters/useQueryValue";
import { FormSequence } from "@/components/players/FormSequence";
import { RankingTypeTabs, SearchInput } from "@/components/rankings/RankingControls";
import { useTablePage } from "@/components/filters/useTablePage";
import { searchKey } from "@/lib/data/search";
import { formatNumber, formatPercent, formatRanking } from "@/lib/formatters";
import { comparisonPath, MAX_SELECTED_PLAYERS, surfaces } from "@/lib/players/comparisons";
import { formWindows, rankForm, type FormWindow, type SeasonForm } from "@/lib/players/form-ranking";
import { getPlayerProfilePath, getTournamentDetailPath } from "@/lib/routes";

export function FormRankingsBoard({ form }: { form: SeasonForm }) {
  const [size, setSize] = useQueryValue<FormWindow>("window", "10", formWindows, true);
  const [surface, setSurface] = useQueryValue<string>("surface", "Overall", ["Overall", ...form.courts], true);
  const [query, setQuery] = useQueryValue<string>("q", "", undefined, true);
  const [selected, setSelected] = useState<string[]>([]);
  const rows = useMemo(() => rankForm(form.players, surface, size), [form.players, surface, size]);
  const needle = searchKey(query);
  const filtered = rows.filter(({ player }) => searchKey(player.name).includes(needle) || player.id.includes(needle));
  const { items, controls, range } = useTablePage(filtered);
  const selectedCourt = surfaces.find(court => court === surface) ?? "Hard";
  const { coverage } = form;
  const excluded = coverage.unscored + coverage.walkovers + coverage.unresolved;
  const withResults = form.players.filter(player => player.history[surface]).length;

  function reset() {
    setQuery("");
    setSize("10");
    setSurface("Overall");
  }

  return (
    <>
      <section className="atp-summary atp-summary-three" aria-label="Season coverage">
        <MetricCard label="Season" value={form.season || "n/a"} detail="Latest results in this release" />
        <MetricCard label="Scored" value={formatNumber(coverage.played)} detail="Main-draw matches on all surfaces" />
        <MetricCard label="Excluded" value={formatNumber(excluded)} detail="Walkovers, missing scores or unclear results" />
      </section>
      <section className="atp-filter-panel space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[auto_12rem_minmax(12rem,1fr)_auto] lg:items-end">
          <div className="space-y-2" role="group" aria-label="Form window">
            <p className="atp-filter-label">Match window</p>
            <RankingTypeTabs value={size} onChange={setSize} options={formWindows.map(value => ({ value, label: `Last ${value}` }))} />
          </div>
          <FilterMenu label="Surface" value={surface} onChange={setSurface}
            options={["Overall", ...form.courts].map(value => ({ value, label: value }))} />
          <SearchInput value={query} onChange={setQuery} />
          <FilterReset onClick={reset} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <FilterSummary>Showing <strong className="text-slate-950">{range}</strong>{needle ? ` · ${rows.length} ranked` : " ranked"}</FilterSummary>
          <span>{withResults - rows.length} players have fewer than {size} scored matches in this view.</span>
        </div>
        <details className="text-sm leading-6 text-slate-600">
          <summary className="w-fit cursor-pointer rounded font-semibold text-slate-800">How form is ranked</summary>
          <p className="mt-2 max-w-3xl">
            The {form.season} main draw excludes qualifying, {coverage.walkovers} walkovers, {coverage.unscored} results
            without a score and {coverage.unresolved} other incomplete records. Retirements with a score count.
            Only players with a full window on the selected surface enter the ranking.
          </p>
          <p className="mt-2 max-w-3xl">
            Dates show when each event began. Results follow the order of the draws, newest event and latest round first.
            Within a round, dates can be approximate. Ties use the published row order, last row first.
            Search keeps each player’s original rank.
          </p>
        </details>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          {selected.length === 0 && <span>Select up to three active players to compare.</span>}
          {selected.map(id => {
            const name = form.players.find(player => player.id === id)?.name;
            return <button key={id} type="button" className="min-h-11 rounded-full border border-lime-300 bg-lime-50 px-3 font-semibold text-slate-900"
              aria-label={`Remove ${name} from comparison`} onClick={() => setSelected(selected.filter(value => value !== id))}>
              {name} <span aria-hidden="true">×</span>
            </button>;
          })}
        </div>
        {selected.length > 0 && <Link prefetch={false}
          href={comparisonPath({ ids: selected, surface: selectedCourt, range: "all" })}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800">
          Compare ({selected.length}) <ArrowRight aria-hidden size={16} />
        </Link>}
      </div>
      {rows.length > 0 && !filtered.length ? (
        <EmptyState title="No ranked players match your search" description="Try another player or a shorter match window." />
      ) : !items.length ? (
        <EmptyState title="No players have enough results" description="Choose a shorter match window or another surface." />
      ) : (
        <div className="atp-table-shell">
          <div id="ranking-table" className="overflow-x-auto scroll-mt-24" tabIndex={0} role="region" aria-label="Form rankings">
            <table className="atp-table atp-form-table text-left">
              <thead>
                <tr>
                  {["Rank", "Player", "W–L", "Win rate", "Last five", "Latest scored event", "Compare"].map(label => (
                    <th scope="col" key={label} className="whitespace-nowrap px-4 py-3">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map(({ player, record, wins, rank, sequence, skipped }) => {
                  const picked = selected.includes(player.id);
                  return (
                    <tr key={player.id} className="hover:bg-lime-50/50">
                      <td className="px-4 py-3"><span className="rounded-md bg-slate-950 px-2 py-1 text-xs font-semibold text-white">{formatRanking(rank)}</span></td>
                      <th scope="row" className="min-w-[7rem] px-4 py-3 text-sm font-semibold text-slate-950">
                        {player.hasProfile ? <Link prefetch={false} href={getPlayerProfilePath(player.id)} className="atp-table-link">{player.name}</Link> : player.name}
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">
                        {wins}–{Number(size) - wins}
                        {skipped > 0 && <span className="mt-1 block text-xs font-medium text-amber-900">{skipped} unscored</span>}
                      </td>
                      <td className="min-w-[6rem] px-4 py-3 text-sm font-medium">
                        {formatPercent(wins / Number(size), 1)}
                        <div className="mt-1.5 h-1 w-full rounded-full bg-slate-200" aria-hidden="true">
                          <div className="h-full rounded-full bg-lime-600" style={{ width: formatPercent(wins / Number(size), 2) }} />
                        </div>
                      </td>
                      <td className="px-4 py-3"><FormSequence results={sequence} /></td>
                      <td className="max-w-[17rem] px-4 py-3">
                        <Link className="atp-table-link line-clamp-2 text-sm" prefetch={false}
                          href={`${getTournamentDetailPath(record.slug)}?view=path&player=${player.id}#tournament-results`}>{record.event}</Link>
                        <span className="block whitespace-nowrap text-xs text-slate-600">Start {record.start}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {player.active ? (
                          <label className="inline-grid h-11 w-11 cursor-pointer place-items-center">
                            <input type="checkbox" className="h-5 w-5 accent-slate-950" aria-label={`Compare ${player.name}`}
                              checked={picked} disabled={!picked && selected.length >= MAX_SELECTED_PLAYERS}
                              onChange={() => setSelected(picked ? selected.filter(value => value !== player.id) : [...selected, player.id])} />
                          </label>
                        ) : <span className="text-xs text-slate-600">Inactive</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {controls}
        </div>
      )}
    </>
  );
}
