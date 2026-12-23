import assert from "node:assert/strict";
import test from "node:test";
import { checkedRankingSnapshot, lastPublishedRanking } from "./ranking-snapshot.ts";

const date = "2030-01-07";
const row = {
  ranking_date: date, player_id: "1", player_name: "Player A", atp_rank: "1", atp_points: "80",
  atp_points_change: "", atp_rank_change: "", country: "", age: "", source_file: ""
};

test("ranking snapshots preserve unlinked players and reject stale, mixed or incomplete weeks", () => {
  const rows = [row, { ...row, player_id: "", player_name: "Player B", atp_rank: "2" }];
  assert.equal(checkedRankingSnapshot(rows, date, 2), rows);
  assert.throws(() => checkedRankingSnapshot(rows, "2030-01-14", 2));
  assert.throws(() => checkedRankingSnapshot([row, { ...row, ranking_date: "2030-01-14" }], date, 2));
  assert.throws(() => checkedRankingSnapshot([row], date, 2));
  assert.throws(() => checkedRankingSnapshot([{ ...row, player_name: "" }], date, 1));
  assert.throws(() => checkedRankingSnapshot([], date, 0));
});

test("old profile links can point to the last published week only for an unambiguous ID", () => {
  const recent = { ...row, ranking_date: "2030-01-14", player_id: "1.0" };
  const weeks = { [date]: 2, [recent.ranking_date]: 1 };
  const hidden = { ...row, ranking_date: "2030-01-21" };
  assert.equal(lastPublishedRanking("1", [recent, hidden, row], weeks), recent);
  assert.equal(lastPublishedRanking("1", [hidden], weeks), undefined);
  assert.equal(lastPublishedRanking("1", [row, row], weeks), undefined);
  assert.equal(lastPublishedRanking("1", [row, { ...recent, player_name: "Another" }], weeks), undefined);
  assert.equal(lastPublishedRanking("1", [{ ...row, player_id: "10" }], weeks), undefined);
  assert.equal(lastPublishedRanking("", [{ ...row, player_id: "" }], weeks), undefined);
});
