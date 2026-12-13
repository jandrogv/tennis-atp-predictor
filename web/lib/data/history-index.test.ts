import assert from "node:assert/strict";
import test from "node:test";
import { createHistoryReader, indexHistory } from "./history-index.ts";
import { parseCsv } from "./csv-parser.ts";

test("history projection keeps separate runs, decimal identifiers and quoted names", () => {
  const select = indexHistory('player_id,player_name,elo\r\n1.0,"A, B",12\r\n1,C,13\r\n2,D,14\r\n1,E,15');
  const rows = parseCsv(select(new Set(["1"])));
  assert.deepEqual(rows.map(row => row.elo), ["12", "13", "15"]);
  assert.equal(rows[0].player_name, "A, B");
  assert.deepEqual(parseCsv(select(new Set(["22"]))), []);
  assert.throws(() => indexHistory("other,name\n1,A"));
});

test("history revalidates the source, retries errors and replaces the index when the ETag changes", async t => {
  const read = createHistoryReader();
  let tag = "v1";
  t.mock.method(globalThis, "fetch", async () => tag === "error" ? new Response("", { status: 503 }) :
    new Response("player_id,elo\n1," + tag, { headers: { etag: tag } }));
  const load = () => read("history", new Set(["1"]), new AbortController().signal);
  assert.match(await load(), /v1/);
  assert.match(await load(), /v1/);
  tag = "error";
  await assert.rejects(load());
  tag = "v2";
  assert.match(await load(), /v2/);
});
