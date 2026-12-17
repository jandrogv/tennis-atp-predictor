import assert from "node:assert/strict";
import test from "node:test";
import type { MatchCard, TournamentDetail } from "../data/types.ts";
import { currentPredictions, getTournamentStatus } from "./tournament-presentation.ts";

test("predictions expire after the edition ends, even when match_date is the opening day", () => {
  const event = tournament({});
  const card = { tournament_name: event.tournament_name, year: event.year, match_date: event.start_date } as MatchCard;
  const visible = (date: string, events = [event]) => currentPredictions([card], events, date);
  assert.deepEqual(visible("2026-07-12"), [card]);
  assert.deepEqual(visible("2026-07-19"), [card]);
  assert.deepEqual(visible("2026-07-20"), []);
  assert.deepEqual(visible("2026-07-15", [tournament({ year: "2025" })]), []);
  assert.deepEqual(visible("2026-07-15", [tournament({ end_date: "" })]), []);
  assert.deepEqual(visible("2026-07-10", [tournament({ end_date: "2026-07-11" })]), []);
  assert.deepEqual(visible("2026-07-15", [tournament({ tournament_name: "Another Open" })]), []);
});

test("prediction IDs survive renames, reject conflicts and expire by UTC end date", () => {
  const event = tournament({ tournament_id: "2027-0339", year: "2027", start_date: "2026-12-30", end_date: "2027-01-05" });
  const card = { tournament_id: "2027-0339", tournament_name: "Old name", year: "2027" } as MatchCard;
  assert.deepEqual(currentPredictions([card], [event], "2026-12-31"), [card]);
  assert.deepEqual(currentPredictions([card], [event], "2027-01-05"), [card]);
  assert.deepEqual(currentPredictions([card], [event], "2027-01-06"), []);
  const conflict = { ...card, tournament_name: event.tournament_name, tournament_id: "2027-0999" };
  assert.deepEqual(currentPredictions([conflict], [event], "2027-01-02"), []);
  const legacy = { ...conflict, tournament_id: "" };
  assert.deepEqual(currentPredictions([legacy], [event, { ...event, tournament_id: "2027-0999" }], "2027-01-02"), []);
  assert.deepEqual(currentPredictions([legacy], [event], "2027-01-02"), [legacy]);
  assert.deepEqual(currentPredictions([card], [{ ...event, end_date: "2027-02-31" }], "2027-01-02"), []);
});

test("tournament status is derived only from inclusive start and end dates", () => {
  const current = tournament({ start_date: "2026-07-13", end_date: "2026-07-19" });

  assert.equal(getTournamentStatus(current, "2026-07-12"), "Upcoming");
  assert.equal(getTournamentStatus(current, "2026-07-13"), "In progress");
  assert.equal(getTournamentStatus(current, "2026-07-19"), "In progress");
  assert.equal(getTournamentStatus(current, "2026-07-20"), "Completed");
  assert.equal(
    getTournamentStatus({ ...current, tournament_date: "", start_date: "", end_date: "" }, "2026-07-17"),
    null
  );
});

function tournament(overrides: Partial<TournamentDetail>): TournamentDetail {
  return {
    tournament_id: "sample",
    tournament_slug: "sample",
    tournament_name: "Sample",
    year: "2026",
    surface: "Hard",
    tournament_date: "2026-07-13",
    start_date: "2026-07-13",
    end_date: "2026-07-19",
    location: "Sample City",
    country: "",
    draw_size: "32",
    prize_money: "$100,000",
    last_winner: "Sample Winner",
    has_completed_matches: "true",
    has_predictions: "false",
    completed_matches_count: "31",
    predictions_count: "0",
    ...overrides
  };
}
