"use client";

import { unpackRows, type ColumnRows } from "@/lib/data/columns";
import { useQueryValue } from "@/components/filters/useQueryValue";
import { EloChart, EloRangeControls } from "@/components/charts/EloChart";
import { ComparisonActions } from "@/components/compare/ComparisonActions";
import { FormSequence } from "@/components/players/FormSequence";
import { comparisonSlots, MAX_SELECTED_PLAYERS, surfaces, type Surface } from "@/lib/players/comparisons";
import { eloPoints, type EloRange } from "@/lib/players/elo-series";
import Link from "next/link";
import { createHistoryReader } from "@/lib/data/history-index";
import { parseCsv } from "@/lib/data/csv-parser";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { LoadingState } from "@/components/LoadingState";
import { SurfaceBadge } from "@/components/cards/SurfaceBadge";
import { FilterMenu, type FilterOption } from "@/components/filters";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ComparePlayer, PlayerEloHistory, PlayerSurfaceEloHistory } from "@/lib/data/types";
import { formatNumber, formatNullable, formatPercent, formatRanking, toNumber } from "@/lib/formatters";
import { normalizePlayerId, resolvePlayerProfile } from "@/lib/routes";

type BestMetricKey =
  | "atp_rank"
  | "atp_points"
  | "elo"
  | "hard_elo"
  | "clay_elo"
  | "grass_elo"
  | "carpet_elo"
  | "wins"
  | "losses"
  | "win_rate";
type BestMetricMap = Partial<Record<BestMetricKey, Set<string>>>;

const playerColors = ["#0f172a", "#2563eb", "#16a34a"];
const metricDirections: Record<BestMetricKey, "higher" | "lower"> = {
  atp_rank: "lower",
  atp_points: "higher",
  elo: "higher",
  hard_elo: "higher",
  clay_elo: "higher",
  grass_elo: "higher",
  carpet_elo: "higher",
  wins: "higher",
  losses: "lower",
  win_rate: "higher"
};

type FormPreview = { season: string; recent: Record<string, { results: string; skipped: number; start: string }> };

export function PlayerComparator({ data, recent, season }: { data: ColumnRows<ComparePlayer> } & FormPreview) {
  const players = useMemo(() => unpackRows(data), [data]);
  const [selection, setSelection] = useQueryValue<string>("players", "");
  const [range, setRange] = useQueryValue<EloRange>("range", "all", ["all", "30", "10"]);
  const { slots: selectedIds, unavailable } = useMemo(() => comparisonSlots(selection, id => {
    const player = resolvePlayerProfile(players, id);
    return player && normalizePlayerId(player.player_id);
  }), [selection, players]);
  const [readHistory] = useState(createHistoryReader);
  const [retry, setRetry] = useState(0);
  const [surface, setSurface] = useQueryValue<Surface>("surface", "Hard", surfaces);
  const [eloHistory, setEloHistory] = useState<PlayerEloHistory[]>([]);
  const [surfaceHistory, setSurfaceHistory] = useState<PlayerSurfaceEloHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const selectedPlayers = useMemo(
    () =>
      selectedIds
        .filter(Boolean)
        .map((id) => players.find((player) => normalizePlayerId(player.player_id) === id))
        .filter((player): player is ComparePlayer => Boolean(player)),
    [players, selectedIds]
  );
  const selectedIdSet = useMemo(() => new Set(selectedPlayers.map((player) => normalizePlayerId(player.player_id))), [selectedPlayers]);

  useEffect(() => {
    if (selectedIdSet.size === 0) {
      setEloHistory([]);
      setSurfaceHistory([]);
      setHistoryError("");
      setHistoryLoading(false);
      return;
    }

    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError("");

    Promise.all([
      readHistory("/data/web_player_elo_history.csv", selectedIdSet, controller.signal),
      readHistory("/data/web_player_surface_elo_history.csv", selectedIdSet, controller.signal)
    ])
      .then(([overallRows, surfaceRows]) => {
        if (controller.signal.aborted) {
          return;
        }
        setEloHistory(parseCsv(overallRows) as PlayerEloHistory[]);
        setSurfaceHistory(parseCsv(surfaceRows) as PlayerSurfaceEloHistory[]);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) {
          setHistoryError(error.message);
          setEloHistory([]);
          setSurfaceHistory([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHistoryLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [selectedIdSet, readHistory, retry]);

  const series = useMemo(() => {
    const overall = [];
    const bySurface = [];
    for (let index = 0; index < selectedPlayers.length; index += 1) {
      const player = selectedPlayers[index];
      const id = normalizePlayerId(player.player_id);
      const label = player.player_name || `Player ${id}`;
      const color = playerColors[index];
      overall.push({ label, color, points: eloPoints(eloHistory.filter(row => normalizePlayerId(row.player_id) === id)) });
      bySurface.push({ label, color, points: eloPoints(surfaceHistory.filter(row =>
        normalizePlayerId(row.player_id) === id && row.surface === surface)) });
    }
    return { overall, bySurface };
  }, [selectedPlayers, eloHistory, surfaceHistory, surface]);
  const bestMetrics = useMemo(() => buildBestMetricMap(selectedPlayers), [selectedPlayers]);

  return (
    <div className="space-y-6">
      <Card className="relative z-20 overflow-visible">
        <CardHeader>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle>Player selection</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Choose up to three active players. Duplicate selections are disabled.</p>
            </div>
            <span className="self-start sm:self-end"><Badge tone="info">Max 3 players</Badge></span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-3">
            {Array.from({ length: MAX_SELECTED_PLAYERS }).map((_, index) => (
              <PlayerSelect
                key={index}
                label={`Player ${index + 1}`}
                value={selectedIds[index] ?? ""}
                players={players}
                selectedIds={selectedIds}
                onChange={(value) => {
                  setSelection(selectedIds.map((item, itemIndex) => itemIndex === index ? value : item).join(",").replace(/,+$/, ""));
                }}
              />
            ))}
          </div>
          {unavailable > 0 && (
            <p role="status" className="text-sm text-amber-900">
              Some players could not be selected. Check for duplicate IDs, inactive players or more than three entries.
            </p>
          )}
          <ComparisonActions current={{ ids: Array.from(selectedIdSet), surface, range }}
            playerLabel={id => resolvePlayerProfile(players, id)?.player_name} />
        </CardContent>
      </Card>

      {selectedPlayers.length === 0 ? (
        <EmptyState
          title="Select active players to compare"
          description="Choose up to three active players to compare ATP rank, Elo ratings and Elo evolution."
        />
      ) : (
        <>
          <ComparisonTable players={selectedPlayers} bestMetrics={bestMetrics} recent={recent} season={season} />

          {historyError ? (
            <div className="text-center" role="alert">
              <EmptyState title="Could not load Elo history" description={historyError} />
              <button className="min-h-11 font-semibold underline" onClick={() => setRetry(value => value + 1)}>Retry</button>
            </div>
          ) : null}

          {!historyError && <section className="space-y-4">
            <EloRangeControls value={range} onChange={setRange} />
            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="min-w-0 overflow-hidden">
                <CardHeader className="flex items-center xl:min-h-[73px]"><CardTitle>Overall Elo evolution</CardTitle></CardHeader>
                <CardContent>
                  {historyLoading ? (
                    <LoadingState title="Loading Elo history" description="Preparing the selected players’ ratings." rows={2} />
                  ) : <EloChart key={range} series={series.overall} title="Overall Elo evolution" range={range} />}
                </CardContent>
              </Card>
              <Card className="min-w-0 overflow-hidden">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle>Surface Elo evolution</CardTitle>
                    <SurfaceTabs value={surface} onChange={setSurface} />
                  </div>
                </CardHeader>
                <CardContent>
                  {historyLoading ? (
                    <LoadingState title="Loading surface Elo history" description={`Preparing ${surface} ratings.`} rows={2} />
                  ) : <EloChart key={surface + range} series={series.bySurface} title={`${surface} surface Elo evolution`} range={range} />}
                </CardContent>
              </Card>
            </div>
          </section>}
        </>
      )}
    </div>
  );
}

function PlayerSelect({
  label,
  value,
  players,
  selectedIds,
  onChange
}: {
  label: string;
  value: string;
  players: ComparePlayer[];
  selectedIds: string[];
  onChange: (value: string) => void;
}) {
  const disabledIds = new Set(selectedIds.filter((id) => id && id !== value));
  const playerOptions: Array<FilterOption<string>> = [
    { value: "", label: "Select active player" },
    ...players.map((player) => {
      const playerId = normalizePlayerId(player.player_id);
      return {
        value: playerId,
        label: `${player.player_name} ${formatRanking(player.atp_rank)}`,
        disabled: disabledIds.has(playerId)
      };
    })
  ];

  return (
    <FilterMenu
      label={label}
      value={value}
      options={playerOptions}
      onChange={onChange}
      ariaLabel={`${label} selector`}
    />
  );
}
const metrics: Array<[BestMetricKey | "matches_played" | "best_surface", string]> = [
  ["atp_rank", "ATP rank"], ["atp_points", "ATP points"], ["elo", "Overall Elo"],
  ["hard_elo", "Hard Elo"], ["clay_elo", "Clay Elo"], ["grass_elo", "Grass Elo"],
  ["carpet_elo", "Carpet Elo"], ["matches_played", "Matches played"], ["wins", "Wins"],
  ["losses", "Losses"], ["win_rate", "Win rate"], ["best_surface", "Best surface"]
];

function ComparisonTable({ players, bestMetrics, recent, season }: { players: ComparePlayer[]; bestMetrics: BestMetricMap } & FormPreview) {
  return (
    <div className="atp-table-shell">
      <div className="overflow-x-auto" role="region" aria-label="Player comparison" tabIndex={0}>
        <table className="atp-table text-right">
          <thead><tr>
            <th className="sticky left-0 bg-[#f7faf1] p-4 text-left">Metric</th>
            {players.map((player, index) => (
              <th key={player.player_id} scope="col" className="min-w-[7rem] p-4">
                <Link prefetch={false} className="font-semibold text-slate-950 underline underline-offset-4" href={`/players/${normalizePlayerId(player.player_id)}`}>
                  <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: playerColors[index] }} />
                  {formatNullable(player.player_name)}
                </Link>
                <span className="mt-1 block text-xs font-normal text-slate-600">ID {normalizePlayerId(player.player_id)}</span>
              </th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <th scope="row" className="sticky left-0 bg-[#f7faf1] px-4 py-3 text-left font-medium">
                <Link prefetch={false} href="/rankings/form?window=5" className="atp-table-link">{season} form</Link>
                <span className="block text-xs text-slate-600">Last five scored<br />All surfaces</span>
              </th>
              {players.map(player => {
                const form = recent[normalizePlayerId(player.player_id)];
                return (
                  <td key={player.player_id} className="px-4 py-3">
                    {form ? <>
                      <FormSequence results={form.results} />
                      <span className="mt-1 block text-xs text-slate-600">
                        Event start {form.start}{form.skipped > 0 ? ` · ${form.skipped} unscored` : ""}
                      </span>
                    </> : "n/a"}
                  </td>
                );
              })}
            </tr>
            {metrics.map(([key, label]) => (
              <tr key={key} className="hover:bg-lime-50/60">
                <th scope="row" className="sticky left-0 bg-[#f7faf1] px-4 py-3 text-left font-medium">{label}</th>
                {players.map(player => {
                  const best = key !== "matches_played" && key !== "best_surface" && isBestMetric(bestMetrics, player, key);
                  return (
                    <td key={player.player_id} className="px-4 py-3 font-semibold">
                      {best && <span className="mr-2 inline-block rounded bg-lime-100 px-1.5 text-xs text-lime-900">Best</span>}
                      {key === "best_surface" ? (player.best_surface ? <SurfaceBadge surface={player.best_surface} /> : "n/a")
                        : key === "win_rate" ? formatPercent(winRateForPlayer(player))
                        : key === "atp_rank" ? formatRanking(player.atp_rank)
                        : formatNumber(player[key], key.endsWith("elo") ? 1 : 0)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function buildBestMetricMap(players: ComparePlayer[]): BestMetricMap {
  if (players.length < 2) {
    return {};
  }

  return (Object.keys(metricDirections) as BestMetricKey[]).reduce<BestMetricMap>((bestMetrics, metric) => {
    const values = players
      .map((player) => ({
        playerId: normalizePlayerId(player.player_id),
        value: getMetricValue(player, metric)
      }))
      .filter((item): item is { playerId: string; value: number } => item.value !== null);

    if (values.length < 2) {
      return bestMetrics;
    }

    const direction = metricDirections[metric];
    const bestValue =
      direction === "lower"
        ? Math.min(...values.map((item) => item.value))
        : Math.max(...values.map((item) => item.value));
    const winners = values.filter((item) => Math.abs(item.value - bestValue) < 0.000001);

    if (winners.length === 0 || winners.length === values.length) {
      return bestMetrics;
    }

    bestMetrics[metric] = new Set(winners.map((item) => item.playerId));
    return bestMetrics;
  }, {});
}

function isBestMetric(bestMetrics: BestMetricMap, player: ComparePlayer, metric: BestMetricKey): boolean {
  return bestMetrics[metric]?.has(normalizePlayerId(player.player_id)) ?? false;
}

function getMetricValue(player: ComparePlayer, metric: BestMetricKey): number | null {
  if (metric === "win_rate") {
    return winRateForPlayer(player);
  }
  return toNumber(player[metric]);
}

function winRateForPlayer(player: ComparePlayer): number | null {
  const wins = toNumber(player.wins);
  const losses = toNumber(player.losses);
  if (wins === null || losses === null || wins + losses <= 0) {
    return null;
  }
  return wins / (wins + losses);
}

function SurfaceTabs({ value, onChange }: { value: Surface; onChange: (surface: Surface) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-full border border-slate-950/[0.06] bg-white/55 p-1 shadow-sm">
      {surfaces.map((surface) => (
        <button
          key={surface}
          type="button"
          aria-pressed={surface === value}
          onClick={() => onChange(surface)}
          className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold xl:min-h-0 shadow-sm transition ${
            value === surface
              ? "border-slate-950 bg-slate-950 text-white"
              : "border-transparent bg-transparent text-slate-600 hover:bg-white hover:text-slate-950"
          }`}
        >
          {surface}
        </button>
      ))}
    </div>
  );
}
