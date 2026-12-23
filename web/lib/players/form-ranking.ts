import type { seasonResultFacts } from "../tournaments/result-facts.ts";
import type { PlayerProfile } from "../data/types.ts";

export const formWindows = ["5", "10", "30"] as const;
export type FormWindow = (typeof formWindows)[number];
export type FormHistory = {
  results: string;
  gaps: number[];
  start: string;
  event: string;
  slug: string;
};
type PlayerForm = {
  id: string;
  name: string;
  active: boolean;
  hasProfile: boolean;
  history: Record<string, FormHistory>;
};
export type SeasonForm = ReturnType<typeof buildSeasonForm>;

export function buildSeasonForm(season: string, results: ReturnType<typeof seasonResultFacts>[], profiles: Map<string, PlayerProfile>) {
  const players = new Map<string, PlayerForm>();
  const courts = new Set<string>();
  const coverage = { played: 0, walkovers: 0, unscored: 0, unresolved: 0 };
  const eligible = results.filter(result => {
    if (result.match.year !== season) return false;
    if (result.kind === "walkover") {
      coverage.walkovers++;
      return false;
    }
    if (!result.start || !result.date || !result.identified || result.stage < 0) {
      coverage.unresolved++;
      return false;
    }
    coverage[result.kind]++;
    return true;
  });
  // Match dates may be edition boundaries, even within a single draw.
  // Reverse the same progression shown in Paths, including tied group rows.
  eligible.sort((a, b) => a.start.localeCompare(b.start)
    || a.match.tournament_id.localeCompare(b.match.tournament_id)
    || a.stage - b.stage || a.date.localeCompare(b.date)).reverse();

  for (const { match, start, first, second, winner, kind } of eligible) {
    const court = /^(Hard|Grass|Clay|Carpet)$/.test(match.surface) ? match.surface : "";
    if (court) courts.add(court);
    for (const id of [first, second]) {
      let player = players.get(id);
      if (!player) {
        const profile = profiles.get(id);
        const name = profile?.player_name || (id === first ? match.player_1_name : match.player_2_name);
        player = {
          id, name: name || `Player ${id}`, active: profile?.is_active.toLowerCase() === "true",
          hasProfile: Boolean(profile), history: {}
        };
        players.set(id, player);
      }
      for (const key of court ? ["Overall", court] : ["Overall"]) {
        const record = player.history[key] ??= { results: "", gaps: [], start: "", slug: "", event: "" };
        if (record.results.length >= 30) continue;
        if (kind === "unscored") {
          record.gaps.push(record.results.length);
          continue;
        }
        if (!record.results) {
          record.start = start;
          record.slug = match.tournament_slug;
          record.event = match.tournament_name;
        }
        record.results += id === winner ? "W" : "L";
      }
    }
  }
  return { season, coverage, courts: Array.from(courts).sort(), players: Array.from(players.values()) };
}

export function rankForm(players: PlayerForm[], surface: string, window: FormWindow) {
  const size = Number(window);
  const rows = players.flatMap(player => {
    const record = player.history[surface];
    if (!record || record.results.length < size) return [];
    const sequence = record.results.slice(0, size);
    const wins = sequence.split("W").length - 1;
    const skipped = record.gaps.filter(position => position < size).length;
    return [{ player, record, sequence, wins, skipped, rank: 0 }];
  });
  rows.sort((a, b) => b.wins - a.wins || a.player.name.localeCompare(b.player.name, "en") || a.player.id.localeCompare(b.player.id));
  rows.forEach((row, i) => {
    row.rank = i && rows[i - 1].wins === row.wins ? rows[i - 1].rank : i + 1;
  });
  return rows;
}
