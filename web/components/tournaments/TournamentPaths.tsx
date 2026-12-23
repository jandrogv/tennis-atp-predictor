"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { FilterMenu } from "@/components/filters";
import { useQueryValue } from "@/components/filters/useQueryValue";
import { formatNumber, formatRanking } from "@/lib/formatters";
import type { TournamentMatch } from "@/lib/data/types";
import { buildDrawPaths, type DrawRanks } from "@/lib/tournaments/draw-paths";
import { resultFacts } from "@/lib/tournaments/result-facts";
import { getPlayerProfilePath, getTournamentMatchDetailPath } from "@/lib/routes";

export function TournamentPaths({ matches, ranks }: { matches: TournamentMatch[]; ranks: DrawRanks | null }) {
  const { paths, unresolved } = useMemo(() => buildDrawPaths(matches.map(resultFacts), ranks ?? {}), [matches, ranks]);
  const [id, setId] = useQueryValue<string>("player", "");
  const selected = paths.find(path => path.id === id);
  const player = selected ?? paths[0];
  // The target may be too short to scroll to until this lazy panel has mounted.
  useEffect(() => {
    if (location.hash === "#tournament-results") {
      document.getElementById("tournament-results")?.scrollIntoView({ block: "start" });
    }
  }, []);

  if (!player) return <EmptyState title="No player paths available" description="This draw has no results with two identified players and a winner." />;

  return (
    <div className="space-y-5">
      <section className="atp-filter-panel flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h3 className="text-xl font-semibold tracking-tight text-slate-950">
            <Link prefetch={false} href={getPlayerProfilePath(player.id)} className="atp-table-link">{player.name}</Link>
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Follow each recorded main-draw round. Lower opponent ranks indicate tougher opposition on paper.
          </p>
          {id && !selected && <p role="status" className="mt-1 text-sm text-amber-900">Player unavailable for this draw. Showing the first listed player.</p>}
        </div>
        <FilterMenu className="min-w-0 md:w-80" label="Player path" value={player.id} onChange={setId}
          options={paths.map(path => ({ value: path.id, label: `${path.name} · ${path.wins}–${path.losses}` }))} />
      </section>

      <section aria-label="Opponent difficulty" aria-live="polite">
        <dl className="grid grid-cols-2 gap-y-4 sm:grid-cols-4">
          {[
            ["Scored W–L", player.played ? `${player.wins}–${player.losses}` : "n/a"],
            ["Median rank", player.median === null ? "n/a" : "#" + formatNumber(player.median, Number.isInteger(player.median) ? 0 : 1)],
            ["Best rank faced", formatRanking(player.best)],
            ["Top 20 faced", player.ranked ? String(player.top20) : "n/a"]
          ].map(([label, value]) => (
            <div key={label} className="border-l-2 border-lime-500/60 px-3 sm:px-5">
              <dt className="text-xs font-semibold tracking-wide text-slate-600">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-950">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          {ranks === null ? "Opponent rankings could not be loaded." :
            `ATP ranks available for ${player.ranked} of ${player.played} scored matches.`}
          {" "}Figures use the ranks saved with each match. Walkovers and results without a score appear below and do not count.
          {unresolved > 0 && ` ${unresolved} draw results lack verified participants or winners.`}
        </p>
      </section>

      <ol aria-label={`Main draw for ${player.name}`} className="atp-panel divide-y divide-slate-950/[0.07] px-4 sm:px-6">
        {player.steps.map(({ result, won, opponent, opponentName, opponentRank }, index) => {
          const { match, round, kind } = result;
          const played = kind === "played";
          const link = match.match_id && match.has_match_statistics === "true"
            ? getTournamentMatchDetailPath(match.tournament_slug, match.match_id) : null;
          const outcome = played ? (won ? "Win" : "Loss") : (won ? "Listed winner" : "Listed loser");
          return (
            <li key={match.match_id || index} className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-4 pl-5 text-sm lg:grid-cols-[10rem_minmax(0,1fr)_6rem_8rem_minmax(12rem,auto)]">
              <span className="absolute -left-1 h-3 w-3 rounded-full border-2 border-slate-800 bg-lime-200" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-600 md:text-sm">{round}</span>
              <Link prefetch={false} href={getPlayerProfilePath(opponent)} className="atp-table-link col-span-2 w-fit max-w-full break-words font-semibold text-slate-950 lg:col-span-1">
                {opponentName}
              </Link>
              <span className="tabular-nums text-slate-600">{played ? `ATP ${formatRanking(opponentRank)}` : "—"}</span>
              <span className={`col-start-2 row-start-1 w-fit justify-self-end rounded-md px-2 py-1 text-xs font-semibold lg:col-auto lg:row-auto lg:justify-self-start ${
                !played ? "bg-amber-50 text-amber-900" : won ? "bg-lime-100 text-lime-900" : "bg-slate-100 text-slate-700"
              }`}>{outcome}</span>
              <span className="col-span-2 font-medium tabular-nums lg:col-span-1 lg:text-right">
                {link ? (
                  <Link prefetch={false} href={link} aria-label={`View ${round} statistics against ${opponentName}, ${match.score}`}
                    className="atp-table-link inline-flex min-h-9 items-center gap-1">
                    {match.score}<ArrowUpRight size={14} aria-hidden />
                  </Link>
                ) : kind === "unscored" ? "Score unavailable" : match.score}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs leading-5 text-slate-600">
        Scores list the winner first. Missing rounds are left out. Group matches can share the same reference date.
      </p>
    </div>
  );
}
