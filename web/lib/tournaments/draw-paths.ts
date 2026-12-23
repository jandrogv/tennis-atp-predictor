import type { TournamentDetail } from "../data/types.ts";
import type { MatchStatisticsCurrentFile } from "../data/match-statistics-types.ts";
import type { ResultFacts } from "./result-facts.ts";

type Ranks = { first: string; second: string; winner: string; firstRank: number | null; secondRank: number | null };
export type DrawRanks = Record<string, Ranks>;

function rank(value: number | undefined) {
  return value && Number.isSafeInteger(value) && value > 0 ? value : null;
}

// Only the selected edition and the two public ranks cross the server boundary.
// Include player IDs so a stale CSV cannot silently swap opponents.
export function editionRanks(event: TournamentDetail, file: MatchStatisticsCurrentFile): DrawRanks {
  const ranks: DrawRanks = {};
  if (String(file.year) !== event.year) return ranks;
  for (const [id, record] of Object.entries(file.matches)) {
    if (record.tournament.id !== event.tournament_id || record.tournament.slug !== event.tournament_slug
      || record.year !== file.year || record.matchId !== id) continue;
    const { player1, player2, winnerId } = record.players;
    if (!player1?.id || !player2?.id || !/^\d+$/.test(player1.id) || !/^\d+$/.test(player2.id)) continue;
    ranks[id] = {
      first: player1.id, second: player2.id, winner: winnerId,
      firstRank: rank(record.preMatchContext?.player1?.atpRank),
      secondRank: rank(record.preMatchContext?.player2?.atpRank)
    };
  }
  return ranks;
}

function ranksFor(result: ResultFacts, ranks: DrawRanks) {
  const id = result.match.match_id;
  if (result.kind !== "played" || !id || !Object.hasOwn(ranks, id)) return null;
  const entry = ranks[id];
  if (entry.winner !== result.winner) return null;
  if (entry.first === result.first && entry.second === result.second) return [entry.firstRank, entry.secondRank];
  if (entry.first === result.second && entry.second === result.first) return [entry.secondRank, entry.firstRank];
  return null;
}

type RoundResult = {
  result: ResultFacts;
  won: boolean;
  opponent: string;
  opponentName: string;
  opponentRank: number | null;
};

function summarize(id: string, name: string, steps: RoundResult[]) {
  const played = steps.filter(step => step.result.kind === "played");
  const wins = played.filter(step => step.won).length;
  const ranks = played.flatMap(step => step.opponentRank === null ? [] : [step.opponentRank]).sort((a, b) => a - b);
  const mid = Math.floor(ranks.length / 2);
  const median = !ranks.length ? null : ranks.length % 2 ? ranks[mid] : (ranks[mid - 1] + ranks[mid]) / 2;
  const last = steps[steps.length - 1];
  return {
    id, name, steps, wins, losses: played.length - wins, played: played.length,
    ranked: ranks.length, median, best: ranks[0] ?? null, top20: ranks.filter(value => value <= 20).length,
    stage: last.result.stage, wonFinal: last.result.round === "Finals" && last.won
  };
}

export function buildDrawPaths(results: ResultFacts[], ranks: DrawRanks) {
  const byPlayer = new Map<string, { name: string; steps: RoundResult[] }>();
  const ordered = results.filter(result => result.identified)
    .sort((a, b) => a.stage - b.stage || a.date.localeCompare(b.date));
  for (const result of ordered) {
    const { match, first, second, winner } = result;
    const ranking = ranksFor(result, ranks);
    const ids = [first, second];
    const names = [match.player_1_name || `Player ${first}`, match.player_2_name || `Player ${second}`];
    ids.forEach((id, i) => {
      const other = 1 - i;
      const path = byPlayer.get(id) ?? { name: names[i], steps: [] as RoundResult[] };
      path.steps.push({
        result, won: id === winner, opponent: ids[other], opponentName: names[other],
        opponentRank: ranking?.[other] ?? null
      });
      byPlayer.set(id, path);
    });
  }
  const paths = Array.from(byPlayer, ([id, player]) => summarize(id, player.name, player.steps))
    .sort((a, b) => Number(b.wonFinal) - Number(a.wonFinal) || b.stage - a.stage || b.wins - a.wins
      || a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id));
  return { paths, unresolved: results.length - ordered.length };
}
