import type { TournamentDetail, TournamentMatch } from "../data/types.ts";

export function canonicalRoundLabel(value: string) {
  const normalized = value.trim().toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ");
  if (["f", "final", "finals"].includes(normalized)) return "Finals";
  if (["sf", "semi final", "semi finals", "semifinal", "semifinals"].includes(normalized)) return "Semi-Finals";
  if (["qf", "quarter final", "quarter finals", "quarterfinal", "quarterfinals"].includes(normalized)) return "Quarter-Finals";
  const size = normalized.match(/^(?:r|round of )(16|32|64|128)$/);
  if (size) return `Round of ${size[1]}`;
  if (normalized === "rr" || normalized === "round robin") return "Round Robin";
  return value;
}

const stages = ["Round Robin", "Round of 128", "Round of 64", "Round of 32", "Round of 16", "Quarter-Finals", "Semi-Finals", "Finals"];

function stageOf(round: string) {
  const day = round.match(/^round robin day (\d+)$/i);
  return day ? Number(day[1]) : stages.indexOf(round) * 100;
}

function resultKind(score: string): "played" | "walkover" | "unscored" {
  if (/^(wo|walkover)$/i.test(score.replace(/[\s./-]/g, ""))) return "walkover";
  return /\d+\s*[-–]\s*\d+/.test(score) ? "played" : "unscored";
}

function validReference(date: string, season: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Math.abs(Number(date.slice(0, 4)) - Number(season)) > 1) return false;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

function playerId(value: string) {
  return value?.trim().replace(/\.0$/, "").match(/^\d+$/)?.[0] ?? "";
}

export function sameEdition(row: TournamentMatch, tournament: TournamentDetail) {
  return Boolean(row.tournament_id && row.tournament_slug && /^\d{4}$/.test(row.year)
    && row.tournament_id === tournament.tournament_id && row.tournament_slug === tournament.tournament_slug
    && row.year === tournament.year && row.tournament_id.startsWith(row.year + "-"));
}

export function resultFacts(match: TournamentMatch) {
  const first = playerId(match.player_1_id);
  const second = playerId(match.player_2_id);
  const winner = playerId(match.winner_id);
  const round = canonicalRoundLabel(match.round_display || match.round || "Unknown");
  const identified = Boolean(first && second && first !== second && (winner === first || winner === second));
  return {
    match, first, second, winner, identified, round, stage: stageOf(round),
    date: validReference(match.match_date, match.year) ? match.match_date : "",
    kind: resultKind(match.score ?? "")
  };
}

export type ResultFacts = ReturnType<typeof resultFacts>;

export function seasonResultFacts(match: TournamentMatch, event?: TournamentDetail) {
  const start = event && sameEdition(match, event) && validReference(event.start_date, match.year)
    ? event.start_date : "";
  return { ...resultFacts(match), start };
}

/** Match only numeric event codes. A compound team tie is its own edition. */
export function eventCode(event: TournamentDetail) {
  const parts = /^(\d{4})-(\d+)$/.exec(event.tournament_id);
  return parts && parts[1] === event.year && Number(parts[2]) > 0 ? parts[2].padStart(4, "0") : "";
}

export function relatedEditions(current: TournamentDetail, catalog: TournamentDetail[]) {
  const code = eventCode(current);
  if (!code) return [current];
  const editions = catalog.filter(event => eventCode(event) === code && event.tournament_slug);
  if (new Set(editions.map(event => event.year)).size !== editions.length) return [current];
  return editions.sort((a, b) => b.year.localeCompare(a.year));
}

export function editionArchive(catalog: TournamentDetail[], matches: TournamentMatch[]) {
  const byId = new Map(catalog.map(event => [event.tournament_id, event]));
  const counts = new Map<string, number>();
  const finals = new Map<string, ResultFacts[]>();
  for (const match of matches) {
    const event = byId.get(match.tournament_id);
    if (!event || !sameEdition(match, event)) continue;
    const id = match.tournament_id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (canonicalRoundLabel(match.round_display || match.round || "") === "Finals") {
      const rows = finals.get(id) ?? [];
      rows.push(resultFacts(match));
      finals.set(id, rows);
    }
  }
  return catalog.filter(event => counts.has(event.tournament_id)).map(event => {
    const candidates = finals.get(event.tournament_id);
    const final = candidates?.length === 1 && candidates[0].identified ? candidates[0] : null;
    const firstWon = final && final.first === final.winner;
    return {
      id: event.tournament_id, code: eventCode(event), year: event.year, name: event.tournament_name,
      slug: event.tournament_slug, location: event.location, surface: event.surface,
      count: counts.get(event.tournament_id)!, start: event.start_date || event.tournament_date,
      final: final && {
        winner: firstWon ? final.match.player_1_name : final.match.player_2_name,
        opponent: firstWon ? final.match.player_2_name : final.match.player_1_name,
        score: final.kind === "unscored" ? "" : final.match.score,
        matchId: final.match.has_match_statistics === "true" ? final.match.match_id : ""
      }
    };
  }).sort((a, b) => b.year.localeCompare(a.year) || b.start.localeCompare(a.start) || a.id.localeCompare(b.id));
}

export type EditionSummary = ReturnType<typeof editionArchive>[number];
