import type { AtpRanking } from "./types.ts";

/** Only display and cache the complete week requested by the date selector. */
export function checkedRankingSnapshot(rows: AtpRanking[], date: string, expected: number) {
  if (!rows.length || rows.length !== expected || rows.some(row =>
    row.ranking_date !== date || typeof row.player_id !== "string" ||
    !row.player_name?.trim() || !row.atp_rank?.trim() || typeof row.atp_points !== "string"
  )) {
    throw new Error("Ranking snapshot does not match the selected week.");
  }
  return rows;
}

/** A retired profile URL may still have an exact, unambiguous ID in the weekly tables. */
export function lastPublishedRanking(playerId: string, rows: AtpRanking[], weekSizes: Record<string, number>) {
  if (!/^\d+$/.test(playerId)) return;
  const seen = new Set<string>();
  let latest: AtpRanking | undefined;
  for (const row of rows) {
    const date = row.ranking_date;
    if (!Object.hasOwn(weekSizes, date) || row.player_id?.trim().replace(/\.0$/, "") !== playerId) continue;
    if (!row.player_name?.trim() || seen.has(date) || (latest && latest.player_name !== row.player_name)) return;
    seen.add(date);
    if (!latest || date > latest.ranking_date) latest = row;
  }
  return latest;
}
