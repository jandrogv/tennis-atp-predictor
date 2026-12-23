import test from "node:test";
import assert from "node:assert/strict";
import {
  COMPARISON_STORAGE_KEY, MAX_SAVED_COMPARISONS, comparisonPath, comparisonSlots,
  readComparisons, updateComparisons, type Comparison
} from "./comparisons.ts";
import { resolvePlayerProfile } from "../routes.ts";

const pair: Comparison = { ids: ["11", "22"], surface: "Clay", range: "30" };
function memory() {
  const values = new Map<string, string>([["other", "untouched"]]);
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); }
  };
}

test("links reproduce player order, court and chart window, without unrelated state", () => {
  const selection = { ...pair, extra: "private" };
  assert.equal(comparisonPath(selection), "/compare?players=11%2C22&surface=Clay&range=30");
  const players = [{ player_id: "11", profile_aliases: "33" }, { player_id: "22" }];
  const resolve = (id: string) => resolvePlayerProfile(players, id)?.player_id;
  assert.deepEqual(comparisonSlots("33.0,,22", resolve), { slots: ["11", "", "22"], unavailable: 0 });
  assert.deepEqual(comparisonSlots("11,33,unknown,22", resolve), { slots: ["11", "", ""], unavailable: 3 });
});

test("saved selections contain only settings, deduplicate, survive reload and can be removed separately", () => {
  const storage = memory();
  const other = { ...pair, ids: ["33", "22", "11"] };
  const entry = { ...pair, timestamp: "not stored", data: [1, 2] };
  assert.deepEqual(readComparisons(storage), []);
  assert.equal(storage.values.size, 1);
  assert.deepEqual(updateComparisons("save", entry, storage), [pair]);
  assert.deepEqual(updateComparisons("save", entry, storage), [pair]);
  assert.deepEqual(updateComparisons("save", other, storage), [other, pair]);
  assert.deepEqual(readComparisons(storage), [other, pair]);
  assert.deepEqual(updateComparisons("remove", pair, storage), [other]);
  assert.deepEqual(updateComparisons("remove", other, storage), []);
  assert.deepEqual(Array.from(storage.values), [["other", "untouched"]]);
});

test("invalid saved data and access failures never cause silent replacement or loss", () => {
  const storage = memory();
  for (const raw of ["bad", "null", "[{}]", JSON.stringify([pair, pair]), ...[
    { ids: ["22", "22"] }, { ids: ["11"] }, { ids: ["1", "2", "3", "4"] }, { ids: [true, "1"] },
    { ids: ["1", "../x"] }, { range: "bad" }, { surface: "unknown" }
  ].map(data => JSON.stringify([{ ...pair, ...data }]))]) {
    storage.values.set(COMPARISON_STORAGE_KEY, raw);
    assert.equal(readComparisons(storage), null);
    assert.equal(updateComparisons("save", pair, storage), null);
    assert.equal(storage.values.get(COMPARISON_STORAGE_KEY), raw);
  }
  const deny = () => { throw new Error("storage blocked"); };
  assert.equal(readComparisons({ ...storage, getItem: deny }), null);
  assert.equal(updateComparisons("save", pair, { ...memory(), setItem: deny }), null);
  assert.equal(updateComparisons("remove", pair, { ...memory(), removeItem: deny }), null);
});

test("a full list retains earlier saves", () => {
  const storage = memory();
  for (let i = 0; i < MAX_SAVED_COMPARISONS; i++) {
    updateComparisons("save", { ...pair, ids: [String(i), "90"] }, storage);
  }
  const before = readComparisons(storage);
  assert.equal(before?.length, MAX_SAVED_COMPARISONS);
  assert.equal(updateComparisons("save", pair, storage), null);
  assert.deepEqual(readComparisons(storage), before);
});
