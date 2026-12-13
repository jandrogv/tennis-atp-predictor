import assert from "node:assert/strict";
import test from "node:test";
import { RetryablePromiseCache } from "./retryable-promise-cache.ts";

test("reuses one pending and resolved promise per key", async () => {
  const cache = new RetryablePromiseCache();
  let calls = 0;
  const load = async () => {
    calls += 1;
    return { rows: 42 };
  };

  const first = cache.get("players.csv", load);
  const second = cache.get("players.csv", load);
  const [firstResult, secondResult] = await Promise.all([first, second]);
  const thirdResult = await cache.get("players.csv", load);

  assert.equal(calls, 1);
  assert.strictEqual(first, second);
  assert.strictEqual(firstResult, secondResult);
  assert.strictEqual(firstResult, thirdResult);
});

test("evicts a rejected promise so a later call can retry", async () => {
  const cache = new RetryablePromiseCache();
  let calls = 0;
  const load = async () => {
    calls += 1;
    if (calls === 1) {
      throw new Error("temporary read failure");
    }
    return "loaded";
  };

  await assert.rejects(cache.get("rankings.json", load), /temporary read failure/);
  assert.equal(await cache.get("rankings.json", load), "loaded");
  assert.equal(calls, 2);
});

test("older rejection cannot evict a newer file version", async () => {
  const cache = new RetryablePromiseCache();
  let reject!: (e: Error) => void;
  const old = cache.get("file", () => new Promise((_, fail) => { reject = fail; }), "oct");
  const current = cache.get("file", async () => "updated", "nov");
  reject(new Error("superseded"));
  await assert.rejects(old);
  assert.strictEqual(cache.get("file", async () => "stale", "nov"), current);
  assert.equal(await current, "updated");
});
