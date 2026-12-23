import test from "node:test";
import assert from "node:assert/strict";
import { eloPoints, eloWindow, profileEloSeries } from "./elo-series.ts";

test("sort Elo readings by source index and discard missing or invalid values", () => {
  const player = { player_id: "1", player_name: "Player" };
  assert.deepEqual(eloPoints([
    { ...player, match_index: "33", elo: "1512.05" }, { ...player, match_index: "", elo: "1600" },
    { ...player, match_index: "1", elo: "1500" }, { ...player, match_index: "21", elo: "" },
    { ...player, match_index: "21", elo: "1500.2?" }
  ]), [1500, 1512.05]);
  assert.deepEqual(eloPoints([{ ...player, surface: "Hard", surface_match_index: "9", surface_elo: "1550.2" }]),
    [1550.2]);
});

test("profile charts keep only ratings, grouped and sorted by the independent surface indices", () => {
  const player = { player_id: "1", player_name: "Player" };
  const chart = profileEloSeries([{ ...player, match_index: "33", elo: "1512.05" }], [
    { ...player, surface: "Clay", surface_match_index: "3", surface_elo: "1540" },
    { ...player, surface: "Hard", surface_match_index: "11", surface_elo: "1542" },
    { ...player, surface: "Hard", surface_match_index: "2", surface_elo: "1497" }
  ]);
  assert.deepEqual(chart.overall[0].points, [1512.05]);
  assert.deepEqual(chart.surfaces.map(({ label, points }) => [label, points]), [
    ["Hard", [1497, 1542]], ["Clay", [1540]]
  ]);
  assert.deepEqual(profileEloSeries([], []).surfaces, []);
});

test("ranges count exported readings independently, retaining the latest and extrema of each window", () => {
  const points = Array.from({ length: 31 }, (_, i) => i ? 1500 - i : 1899);
  const full = { label: "Overall", points, color: "black" };
  const lines = eloWindow([full, { ...full, points: points.slice(-1) }, { ...full, points: [] }], "10");
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0].points, points.slice(21));
  assert.equal(lines[0].peak, 1479);
  assert.equal(lines[0].low, 1470);
  assert.equal(lines[0].change, -9);
  assert.equal(lines[1].change, null);
  assert.equal(lines[1].peak, lines[1].latest);
  assert.equal(eloWindow([full], "all")[0].peak, 1899);
  assert.equal(eloWindow([full], "30")[0].peak, 1499);
  assert.equal(points.length, 31);
});
