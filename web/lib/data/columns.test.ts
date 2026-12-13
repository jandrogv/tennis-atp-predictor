import test from "node:test";
import assert from "node:assert/strict";
import { packRows, unpackRows } from "./columns.ts";

test("column transport preserves CSV order, empty fields and exact string values", () => {
  const rows = [{ id: "001", name: "Jódar", points: "" }, { points: "0.00", id: "2", name: "A, B" }];
  assert.deepEqual(unpackRows(packRows(rows)), rows);
  assert.deepEqual(unpackRows(packRows([])), []);
});
