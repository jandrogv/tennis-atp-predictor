"use client";

import { unpackRows, type ColumnRows } from "@/lib/data/columns";
import { useQueryValue } from "@/components/filters/useQueryValue";
import { MultiLineChart } from "@/components/charts/EloChart";
import Link from "next/link";
import { createHistoryReader } from "@/lib/data/history-index";
import { parseCsv } from "@/lib/data/csv-parser";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { LoadingState } from "@/components/LoadingState";
import { SurfaceBadge } from "@/components/cards/SurfaceBadge";
import { ZoomableChartFrame } from "@/components/charts/ChartZoom";
import { FilterMenu, type FilterOption } from "@/components/filters";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ComparePlayer, PlayerEloHistory, PlayerSurfaceEloHistory } from "@/lib/data/types";
import { formatNumber, formatNullable, formatPercent, formatRanking, toNumber } from "@/lib/formatters";
import { normalizePlayerId } from "@/lib/routes";

type Surface = "Hard" | "Clay" | "Grass" | "Carpet";
type ChartPoint = { x: number; y: number };
type ChartSeries = { label: string; color: string; points: ChartPoint[] };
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

const MAX_SELECTED_PLAYERS = 3;
const MAX_POINTS_PER_SERIES = 180;
const surfaces: Surface[] = ["Hard", "Clay", "Grass", "Carpet"];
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

export function PlayerComparator({ data }: { data: ColumnRows<ComparePlayer> }) {
  const players = useMemo(() => unpackRows(data), [data]);
  const [selection, setSelection] = useQueryValue<string>("players", "");
  const selectedIds = useMemo(() => {
    const ids = selection.split(",");
    return Array.from({ length: MAX_SELECTED_PLAYERS }, (_, index) => {
      const id = ids[index];
      return id && ids.indexOf(id) === index && players.some(p => normalizePlayerId(p.player_id) === id) ? id : "";
    });
  }, [selection, players]);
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

  const overallSeries = useMemo(
    () => buildOverallSeries(selectedPlayers, eloHistory),
    [eloHistory, selectedPlayers]
  );
  const surfaceSeries = useMemo(
    () => buildSurfaceSeries(selectedPlayers, surfaceHistory, surface),
    [selectedPlayers, surface, surfaceHistory]
  );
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
          <div className="atp-inset flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm text-slate-500">
            <span>
              Active players available: <strong className="text-slate-950">{formatNumber(players.length)}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelection("")}
              className="min-h-11 rounded-md border border-slate-950/[0.08] bg-white/80 px-3 py-1.5 xl:min-h-0 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-lime-300 hover:bg-lime-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500/30"
            >
              Clear selection
            </button>
          </div>
        </CardContent>
      </Card>

      {selectedPlayers.length === 0 ? (
        <EmptyState
          title="Select active players to compare"
          description="Choose up to three active players to compare ATP rank, Elo ratings and Elo evolution."
        />
      ) : (
        <>
          <ComparisonTable players={selectedPlayers} bestMetrics={bestMetrics} />

          {historyError ? (
            <div className="text-center" role="alert">
              <EmptyState title="Could not load Elo history" description={historyError} />
              <button className="min-h-11 font-semibold underline" onClick={() => setRetry(value => value + 1)}>Retry</button>
            </div>
          ) : null}

          <section className="grid gap-6 xl:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader>
                <div>
                  <CardTitle>Overall Elo evolution</CardTitle>
                  <p className="mt-1 text-sm text-slate-500">Aligned by normalized match index for visual comparison.</p>
                </div>
              </CardHeader>
              <CardContent>
                {historyLoading ? (
                  <LoadingState title="Loading Elo history" description="Preparing the selected players' overall Elo curves." rows={2} />
                ) : overallSeries.length > 0 ? (
                  <ZoomableChartFrame
                    title="Overall Elo evolution"
                    description="Aligned by normalized match index for visual comparison."
                    expandedContent={
                      <MultiLineChart series={overallSeries} xLabel="Normalized match index" yLabel="Elo" variant="expanded" />
                    }
                  >
                    <MultiLineChart series={overallSeries} xLabel="Normalized match index" yLabel="Elo" />
                  </ZoomableChartFrame>
                ) : (
                  <EmptyState title="No Elo history available for the selected players." />
                )}
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle>Surface Elo evolution</CardTitle>
                    <p className="mt-1 text-sm text-slate-500">Surface series use a common visual origin.</p>
                  </div>
                  <SurfaceTabs value={surface} onChange={setSurface} />
                </div>
              </CardHeader>
              <CardContent>
                {historyLoading ? (
                  <LoadingState title="Loading surface Elo history" description={`Preparing ${surface} Elo curves for the selected players.`} rows={2} />
                ) : surfaceSeries.length > 0 ? (
                  <div>
                    <ZoomableChartFrame
                      title={`${surface} surface Elo evolution`}
                      description="Surface series use a common visual origin."
                      controls={<SurfaceBadge surface={surface} />}
                      expandedContent={
                        <MultiLineChart
                          series={surfaceSeries}
                          xLabel="Surface match index"
                          yLabel="Surface Elo"
                          alignXOrigin
                          variant="expanded"
                        />
                      }
                    >
                      <MultiLineChart series={surfaceSeries} xLabel="Surface match index" yLabel="Surface Elo" alignXOrigin />
                    </ZoomableChartFrame>
                  </div>
                ) : (
                  <EmptyState title={`No ${surface} surface Elo history for the selected players.`} />
                )}
              </CardContent>
            </Card>
          </section>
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

function ComparisonTable({ players, bestMetrics }: { players: ComparePlayer[]; bestMetrics: BestMetricMap }) {
  return (
    <div className="atp-table-shell">
      <div className="overflow-x-auto" role="region" aria-label="Player comparison" tabIndex={0}>
        <table className="atp-table text-right">
          <thead><tr>
            <th className="sticky left-0 bg-[#f7faf1] p-4 text-left">Metric</th>
            {players.map((player, index) => (
              <th key={player.player_id} scope="col" className="min-w-[7rem] p-4">
                <Link className="font-semibold text-slate-950 underline underline-offset-4" href={`/players/${normalizePlayerId(player.player_id)}`}>
                  <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: playerColors[index] }} />
                  {formatNullable(player.player_name)}
                </Link>
                <span className="mt-1 block text-xs font-normal text-slate-600">ID {normalizePlayerId(player.player_id)}</span>
              </th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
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

function buildOverallSeries(players: ComparePlayer[], history: PlayerEloHistory[]): ChartSeries[] {
  return players
    .map((player, index) => {
      const playerId = normalizePlayerId(player.player_id);
      const points = history
        .filter((row) => normalizePlayerId(row.player_id) === playerId)
        .map((row) => toChartPoint(row.match_index, row.elo))
        .filter((point): point is ChartPoint => point !== null)
        .sort((a, b) => a.x - b.x);
      const firstMatchIndex = points[0]?.x ?? 0;
      const normalizedPoints = points.map((point) => ({
        x: point.x - firstMatchIndex,
        y: point.y
      }));
      return {
        label: player.player_name,
        color: playerColors[index] ?? "#64748b",
        points: downsamplePoints(normalizedPoints)
      };
    })
    .filter((item) => item.points.length > 0);
}

function buildSurfaceSeries(players: ComparePlayer[], history: PlayerSurfaceEloHistory[], surface: Surface): ChartSeries[] {
  return players
    .map((player, index) => {
      const playerId = normalizePlayerId(player.player_id);
      const rawPoints = history
        .filter((row) => normalizePlayerId(row.player_id) === playerId && row.surface === surface)
        .map((row) => toChartPoint(row.surface_match_index, row.surface_elo))
        .filter((point): point is ChartPoint => point !== null)
        .sort((a, b) => a.x - b.x);
      const alignedPoints = rawPoints.map((point, pointIndex) => ({
        x: pointIndex + 1,
        y: point.y
      }));
      return {
        label: player.player_name,
        color: playerColors[index] ?? "#64748b",
        points: downsamplePoints(alignedPoints)
      };
    })
    .filter((item) => item.points.length > 0);
}

function toChartPoint(xValue: string, yValue: string): ChartPoint | null {
  const x = toNumber(xValue);
  const y = toNumber(yValue);
  if (x === null || y === null) {
    return null;
  }
  return { x, y };
}

function downsamplePoints(points: ChartPoint[]): ChartPoint[] {
  if (points.length <= MAX_POINTS_PER_SERIES) {
    return points;
  }
  const sampled: ChartPoint[] = [];
  const step = (points.length - 1) / (MAX_POINTS_PER_SERIES - 1);
  for (let index = 0; index < MAX_POINTS_PER_SERIES; index += 1) {
    sampled.push(points[Math.round(index * step)]);
  }
  return sampled;
}
