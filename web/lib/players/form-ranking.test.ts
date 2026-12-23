import test from "node:test";
import assert from "node:assert/strict";
import type { TournamentDetail, TournamentMatch } from "../data/types.ts";
import { seasonResultFacts } from "../tournaments/result-facts.ts";
import { buildSeasonForm, rankForm } from "./form-ranking.ts";

function row(partial: Partial<TournamentMatch> = {}, start = "2026-03-01") {
  const match = {
    tournament_id: "2026-0012", tournament_slug: "open", year: "2026", match_date: "2026-03-01", surface: "Hard",
    round: "R16", player_1_id: "11", player_2_id: "22", player_1_name: "Ed", player_2_name: "Al",
    winner_id: "11", score: "6-4 6-4", ...partial
  } as TournamentMatch;
  return seasonResultFacts(match, { ...match, start_date: start } as TournamentDetail);
}

test("form requires a scored, attributable result in the released season, with a usable reference", () => {
  const results = [
    row({ year: "2025" }), row({ score: " W.O." }), row({ score: "Walkover" }), row({ score: "W/O" }),
    row({ score: "n/a" }), row({ score: "" }), row({ match_date: "2026-02-29" }), row({ match_date: "1970-01-01" }),
    row({ winner_id: "99" }), row({ player_1_id: "22" }), row({ round: "Unknown" }),
    row({ score: "6-3 3-0 RET" }), row({ match_date: "2025-12-29", player_1_id: "11.0", winner_id: "22" })
  ];
  const form = buildSeasonForm("2026", results, new Map());
  assert.deepEqual(form.coverage, { played: 2, walkovers: 3, unscored: 2, unresolved: 5 });
  assert.equal(form.players.length, 2);
  assert.equal(form.players[0].history.Overall.results, "WL");
  assert.equal(form.players[1].history.Overall.results, "LW");
  assert.deepEqual(rankForm(form.players, "Overall", "5"), []);
});

test("form counts only the requested surface and keeps rematches and gaps inside each window", () => {
  const form = buildSeasonForm("2026", [
    row({ round: "R32", round_display: "Round of 128", winner_id: "22" }),
    row({ round: "F", winner_id: "22" }), row({ round: "R32", score: "n/a" }),
    row({ round: "R64", winner_id: "22" }), row({ round: "R16" }),
    row({ round: "QF" }), row({ round: "SF" }),
    row({ round: "Final", match_date: "2026-04-04", surface: "Clay" })
  ], new Map());
  assert.equal(rankForm(form.players, "Overall", "5")[0].sequence, "WLWWW");
  assert.equal(rankForm(form.players, "Overall", "5")[0].skipped, 0);
  const hard = rankForm(form.players, "Hard", "5");
  assert.equal(hard[0].sequence, "LWWWL");
  assert.equal(hard[0].skipped, 1);
  assert.equal(hard[0].record.start, "2026-03-01");
  assert.equal(hard[1].wins, 2);
  assert.deepEqual(rankForm(form.players, "Clay", "5"), []);
});

test("event starts and draw order take priority over conflicting match reference dates", () => {
  const form = buildSeasonForm("2026", [
    row({ round: "SF", match_date: "2026-03-01", winner_id: "22" }),
    row({ round: "QF", match_date: "2026-03-08" }),
    row({ round: "R16", match_date: "2026-03-08" }),
    row({ round: "R32", match_date: "2026-03-08" }),
    row({ round: "R32", tournament_id: "2026-0001", match_date: "2026-03-08" }, "2026-03-08"),
    row({ round: "R16", tournament_id: "2026-0001", match_date: "2026-03-08", winner_id: "22" }, "2026-03-08"),
    row({ tournament_id: "2025-0001" }), row({}, "2026-02-29")
  ], new Map());
  const player = form.players.find(p => p.id === "11")!;
  assert.equal(player.history.Overall.results, "LWLWWW");
  assert.equal(player.history.Overall.start, "2026-03-08");
  assert.equal(form.coverage.unresolved, 2);
});

test("tied group matches follow the published path in reverse and retain repeated opponents", () => {
  const form = buildSeasonForm("2026", [
    row({ round: "RR" }), row({ round: "RR", winner_id: "22" }), row({ round: "Round Robin Day 2", winner_id: "22" })
  ], new Map());
  assert.equal(form.players[0].history.Overall.results, "LLW");
});

test("ties use competition ranks and full windows, ahead of any search or pagination", () => {
  const matches = ["11", "33"].flatMap(id => Array.from({ length: 5 }, () =>
    row({ player_1_id: id, player_1_name: id, winner_id: id })));
  const form = buildSeasonForm("2026", matches, new Map());
  const rows = rankForm(form.players, "Overall", "5");
  assert.deepEqual(rows.map(row => [row.player.id, row.rank, row.wins]), [["11", 1, 5], ["33", 1, 5], ["22", 3, 0]]);
  assert.equal(rankForm(form.players, "Overall", "10").length, 1);
  assert.equal(rankForm(form.players, "Overall", "30").length, 0);
  assert.equal(rankForm(form.players, "Overall", "5").filter(r => r.player.id === "22")[0].rank, 3);
});
