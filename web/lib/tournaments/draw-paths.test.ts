import test from "node:test";
import assert from "node:assert/strict";
import type { TournamentDetail, TournamentMatch } from "../data/types.ts";
import type { MatchStatisticsCurrentFile, MatchStatisticsRecord } from "../data/match-statistics-types.ts";
import { buildDrawPaths, editionRanks } from "./draw-paths.ts";
import { editionArchive, eventCode, relatedEditions, resultFacts, sameEdition } from "./result-facts.ts";

const event = {
  tournament_id: "2026-0540", tournament_slug: "open-2026", year: "2026", tournament_name: "New sponsor",
  start_date: "2026-06-29", surface: "Grass", last_winner: "Previous champion"
} as TournamentDetail;

function match(patch: Partial<TournamentMatch> = {}) {
  return {
    ...event, match_date: event.start_date, player_1_id: "10", player_1_name: "Kim", player_2_id: "20",
    player_2_name: "Sam", winner_id: "10", score: "7-5 6-1", round: "SF", match_id: "match-1",
    has_match_statistics: "true", ...patch
  } as TournamentMatch;
}

function stats() {
  const record = {
    matchId: "match-1", year: 2026, status: "completed",
    tournament: { id: event.tournament_id, slug: event.tournament_slug },
    players: { player1: { id: "20" }, player2: { id: "10" }, winnerId: "10" },
    preMatchContext: { player1: { atpRank: 20, overallElo: 1800 }, player2: { atpRank: 7 } }
  } as MatchStatisticsRecord;
  return { schemaVersion: 1, matchCount: 1, year: 2026, matches: { "match-1": record } } as MatchStatisticsCurrentFile;
}

test("opponent rank belongs to the correct opponent even if the statistics order differs", () => {
  const file = stats();
  const ranks = editionRanks(event, file);
  assert.deepEqual(ranks["match-1"], { first: "20", second: "10", winner: "10", firstRank: 20, secondRank: 7 });
  const { paths } = buildDrawPaths([resultFacts(match())], ranks);
  assert.equal(paths[0].best, 20);
  assert.equal(paths[0].top20, 1);
  assert.equal(paths[1].best, 7);
  for (const patch of [{ player_2_id: "30" }, { winner_id: "20" }, { match_id: "match-2" }, { match_id: "" }]) {
    assert.equal(buildDrawPaths([resultFacts(match(patch))], ranks).paths[0].ranked, 0);
  }
  for (const patch of [{ tournament_id: "2026-0123" }, { year: "2025" }, { tournament_slug: "another" }]) {
    assert.deepEqual(editionRanks({ ...event, ...patch }, file), {});
    assert.equal(sameEdition(match(patch), event), false);
  }
  file.matches["match-1"].preMatchContext.player1.atpRank = 0;
  assert.equal(editionRanks(event, file)["match-1"].firstRank, null);
  file.matches["match-1"].matchId = "wrong";
  assert.deepEqual(editionRanks(event, file), {});
});

test("paths retain rematches and unscored rounds but count only scored results and known ranks", () => {
  const results = [
    match({ round: "F", match_id: "final", score: "6-4 3-0 RET" }),
    match({ round: "RR", match_id: "group", winner_id: "20" }),
    match({ round: "SF", score: "W/O" }),
    match({ round: "QF", score: "n/a", match_id: "" }),
    match({ round: "Round Robin Day 2", match_id: "other", player_2_id: "30" }),
    match({ winner_id: "31" })
  ].map(resultFacts);
  const { paths, unresolved } = buildDrawPaths(results, {
    group: { first: "10", second: "20", winner: "20", firstRank: 4, secondRank: 20 },
    final: { first: "10", second: "20", winner: "10", firstRank: 4, secondRank: 21 }
  });
  const player = paths[0];
  assert.equal(unresolved, 1);
  assert.deepEqual(player.steps.map(item => item.result.round),
    ["Round Robin", "Round Robin Day 2", "Quarter-Finals", "Semi-Finals", "Finals"]);
  assert.deepEqual([player.wins, player.losses, player.played, player.ranked, player.best, player.median, player.top20],
    [2, 1, 3, 2, 20, 20.5, 1]);
  assert.equal(player.wonFinal, true);
  assert.equal(paths.find(candidate => candidate.id === "30")?.median, null);
  assert.deepEqual(buildDrawPaths([], {}), { paths: [], unresolved: 0 });
});

test("only unambiguous numeric codes connect editions across names and zero padding", () => {
  const previous = { ...event, tournament_id: "2025-540", year: "2025", tournament_name: "Old name", tournament_slug: "old" };
  const namesake = { ...previous, tournament_id: "2025-0123", tournament_name: event.tournament_name };
  const team = { ...previous, tournament_id: "2025-540-1" };
  assert.equal(eventCode(team), "");
  assert.equal(eventCode({ ...event, year: "2024" }), "");
  assert.deepEqual(relatedEditions(event, [namesake, team, previous, event]), [event, previous]);
  assert.deepEqual(relatedEditions(event, [previous, { ...previous, tournament_id: "2025-0540" }, event]), [event]);
  assert.deepEqual(relatedEditions(team, [team, event]), [team]);
});

test("archive uses only a single identified final, ignoring last winner and other editions", () => {
  const final = match({ round_display: "Final", winner_id: "20" });
  assert.equal(editionArchive([event], []).length, 0);
  const [row] = editionArchive([event], [final, match({ tournament_slug: "other" }), match({ round: "Qualifying" })]);
  assert.equal(row.count, 2);
  assert.deepEqual(row.final, { winner: "Sam", opponent: "Kim", score: "7-5 6-1", matchId: "match-1" });
  for (const results of [[match()], [final, final], [{ ...final, winner_id: "99" }]]) {
    assert.equal(editionArchive([event], results)[0].final, null);
  }
  const incomplete = { ...final, score: "n/a", has_match_statistics: "false" };
  assert.deepEqual(editionArchive([event], [incomplete])[0].final, { winner: "Sam", opponent: "Kim", score: "", matchId: "" });
});
