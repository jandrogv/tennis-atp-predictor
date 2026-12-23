import type { PlayerEloHistory, PlayerSurfaceEloHistory } from "../data/types.ts";

export type EloSeries = { label: string; color: string; points: number[] };
export type EloRange = "all" | "30" | "10";

export function eloPoints(rows: (PlayerEloHistory | PlayerSurfaceEloHistory)[]): number[] {
  const points: { index: number; rating: number }[] = [];
  for (const row of rows) {
    const rawIndex = "match_index" in row ? row.match_index : row.surface_match_index;
    const index = Number(rawIndex);
    const raw = "elo" in row ? row.elo : row.surface_elo;
    const rating = Number(raw);
    if (rawIndex?.trim() && Number.isSafeInteger(index) && index >= 0 && raw?.trim() && Number.isFinite(rating)) {
      points.push({ index, rating });
    }
  }
  return points.sort((a, b) => a.index - b.index).map(point => point.rating);
}

const surfaceColors: Record<string, string> = {
  Hard: "#2563eb", Clay: "#c2410c", Grass: "#15803d", Carpet: "#7c3aed"
};

// Keep the full source rows on the server. Each chart needs a single label
// and the ordered ratings, without a repeated name and ID for each reading.
export function profileEloSeries(overall: PlayerEloHistory[], surfaces: PlayerSurfaceEloHistory[]) {
  const groups = new Map<string, PlayerSurfaceEloHistory[]>();
  for (const row of surfaces) {
    const key = row.surface || "Unknown";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  const order = Object.keys(surfaceColors);
  return {
    overall: [{ label: "Overall", color: "#0f172a", points: eloPoints(overall) }],
    surfaces: Array.from(groups, ([label, rows]) => ({
      label, color: surfaceColors[label] ?? "#64748b", points: eloPoints(rows)
    })).sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label))
  };
}

// The export samples long careers. A step represents a published observation,
// and does not imply a calendar interval or a single match.
export function eloWindow(series: EloSeries[], range: EloRange) {
  return series.filter(line => line.points.length > 0).map(line => {
    const points = range === "all" ? line.points : line.points.slice(-Number(range));
    const first = points[0];
    const latest = points[points.length - 1];
    return {
      ...line, points, peak: Math.max(...points), low: Math.min(...points), latest,
      change: points.length > 1 ? latest - first : null
    };
  });
}
