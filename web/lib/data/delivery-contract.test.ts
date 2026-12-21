import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { parseCsv, type CsvRow } from "./csv-parser.ts";
import { validateMatchStatisticsFile } from "./match-statistics-loader.ts";

// Release checks for a checkout that contains only the public application.
const data = "public/data";
const read = (file: string) => readFileSync(join(data, file), "utf8").replace(/^\uFEFF/, "");
const csv = (file: string) => parseCsv(read(file));
const json = (file: string): unknown => JSON.parse(read(file));

function object(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value !== null && typeof value === "object" && !Array.isArray(value), "Expected an object");
}

function count(value: unknown): number {
  assert.ok(typeof value === "number" && Number.isSafeInteger(value) && value >= 0, "Invalid count");
  return value;
}

function checkRelease(manifest: unknown, statistics: unknown, matches: CsvRow[], surfaces: CsvRow[]) {
  object(manifest);
  assert.equal(manifest.schemaVersion, 1, "Unsupported data manifest");
  const season = count(manifest.season);
  const details = validateMatchStatisticsFile(statistics, season);
  assert.equal(count(manifest.matchCount), details.matchCount, "Detail count");
  const current = matches.filter(row => row.year === String(season));
  assert.equal(count(manifest.tournamentRows), current.length, "Season row count");
  const linked = new Set<string>();
  for (const row of matches) {
    assert.match(row.year, /^\d{4}$/, "Invalid tournament year");
    assert.ok(Object.hasOwn(row, "match_id"), "Missing match ID column");
    const id = row.match_id?.trim();
    assert.equal(row.has_match_statistics, id ? "true" : "false", "Inconsistent statistics flag");
    if (!id) continue;
    assert.equal(row.year, String(season), "Linked detail outside the exported season");
    assert.ok(!linked.has(id) && Object.hasOwn(details.matches, id), "Duplicate or missing detail");
    assert.equal(details.matches[id].tournament.id, row.tournament_id, "Detail refers to a different edition");
    linked.add(id);
  }
  assert.equal(linked.size, details.matchCount, "Unreferenced detail");
  let wins = 0;
  let losses = 0;
  for (const row of surfaces) {
    for (const key of ["wins", "losses", "matches"]) {
      assert.match(row[key], /^\d+$/, "Invalid surface count");
    }
    const won = count(Number(row.wins));
    const lost = count(Number(row.losses));
    assert.equal(won + lost, count(Number(row.matches)), "Unbalanced surface");
    wins += won;
    losses += lost;
  }
  assert.equal(wins, count(manifest.profileResults), "Profile win total");
  assert.equal(losses, wins, "Profile loss total");
}

function checkIndex(index: unknown, source: string, keys: string[]) {
  object(index);
  assert.equal(index.version, 2, "Unsupported partition index");
  assert.equal(index.source, source, "Partition source");
  assert.ok(Array.isArray(index.entries) && index.entries.length > 0, "Missing partitions");
  const expected = new Set(keys);
  const entries = index.entries.map((entry: unknown) => {
    object(entry);
    const key = entry.key;
    assert.ok(typeof key === "string" && /^[a-z0-9][a-z0-9-]*$/.test(key), "Invalid partition key");
    assert.ok(expected.delete(key), "Duplicate or unknown partition");
    const file = key + ".csv";
    assert.equal(entry.file, file, "Unexpected partition path");
    return { key, file, rows: count(entry.rows) };
  });
  assert.equal(expected.size, 0, "Incomplete partition index");
  return entries;
}

test("the release manifest reconciles edition links, player results and detail coverage", () => {
  checkRelease(json("data-manifest.json"), json("match-statistics-current.json"),
    csv("web_tournament_matches.csv"), csv("web_player_surface_summary.csv"));
});

const rankingSource = existsSync(join(data, "web_atp_rankings.csv")) ? "web_atp_rankings.csv" : "player_atp_rankings.csv";
for (const [dir, source, field] of [
  ["tournaments", "web_tournament_matches.csv", "tournament_slug"],
  ["atp-rankings", rankingSource, "ranking_date"]
]) {
  test(dir + " partitions in the checkout match the aggregate CSV", () => {
    const groups = new Map<string, CsvRow[]>();
    for (const row of csv(source)) {
      const key = row[field];
      assert.ok(key, "Missing group key");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
    const index = json(dir + "/index.json");
    const keys = dir === "tournaments"
      ? csv("web_tournament_details.csv").map(row => row.tournament_slug)
      : Array.from(groups.keys()).sort().reverse().slice(0, 30);
    const groupKeys = new Set(keys);
    assert.equal(groupKeys.size, keys.length, "Duplicate group key");
    if (dir === "tournaments") {
      for (const key of groups.keys()) assert.ok(groupKeys.has(key), "Match without a tournament");
    } else {
      object(index);
      assert.equal(index.latest, keys[0], "Latest ranking snapshot");
    }
    const entries = checkIndex(index, source, keys);
    assert.deepEqual(readdirSync(join(data, dir)).sort(), ["index.json", ...entries.map(e => e.file)].sort());
    for (const { key, file, rows } of entries) {
      const part = csv(join(dir, file));
      assert.equal(part.length, rows, "Partition row count for " + key);
      const expected = groups.get(key) ?? [];
      assert.ok(part.length === expected.length && part.every((row, i) =>
        JSON.stringify(row) === JSON.stringify(expected[i])), "Partition contents for " + key);
    }
  });
}

test("a synthetic new season can have unlinked matches, but broken releases fail closed", () => {
  const manifest = { schemaVersion: 1, season: 2031, matchCount: 1, tournamentRows: 2, profileResults: 1 };
  const detail = { matchId: "stable", year: 2031, status: "completed", tournament: { id: "2031-001" }, players: {} };
  const stats = { schemaVersion: 1, year: 2031, matchCount: 1, matches: { stable: detail } };
  const linked = { year: "2031", match_id: "stable", tournament_id: "2031-001", has_match_statistics: "true" };
  const unlinked = { ...linked, match_id: "", has_match_statistics: "false" };
  const matches = [linked, unlinked, { ...unlinked, year: "2030" }];
  const surfaces = [{ matches: "2", wins: "1", losses: "1" }];
  checkRelease(manifest, stats, matches, surfaces);
  for (const broken of [
    null, {}, { ...manifest, schemaVersion: 2 }, { ...manifest, season: 2032 },
    { ...manifest, matchCount: "1" }, { ...manifest, tournamentRows: 3 }, { ...manifest, profileResults: -1 }
  ]) assert.throws(() => checkRelease(broken, stats, matches, surfaces));
  for (const rows of [
    [...matches, { ...linked, year: "2030" }],
    [linked, linked], [unlinked, unlinked], [{ ...linked, tournament_id: "2031-002" }, unlinked],
    [{ ...linked, match_id: "unknown" }, unlinked], [{ ...linked, has_match_statistics: "false" }, unlinked]
  ]) assert.throws(() => checkRelease(manifest, stats, rows, surfaces));
  assert.throws(() => checkRelease(manifest, stats, matches, [{ wins: "1", losses: "0", matches: "1" }]));
});

test("incomplete or ambiguous partition indexes are rejected before reading files", () => {
  const entry = { key: "key", file: "key.csv", rows: 0 };
  const index = { version: 2, source: "source.csv", entries: [entry] };
  checkIndex(index, index.source, ["key"]);
  assert.throws(() => checkIndex(index, index.source, ["key", "absent"]));
  for (const entries of [[], [entry, entry], [{ ...entry, rows: -1 }], [{ ...entry, file: "other.csv" }]]) {
    assert.throws(() => checkIndex({ ...index, entries }, index.source, ["key"]));
  }
});
