import test from "node:test";
import assert from "node:assert/strict";
import { directoryName, searchKey } from "./search.ts";

test("search treats accent, spacing and apostrophe variants consistently", () => {
  assert.equal(searchKey("  Jo\u0301dar "), searchKey("Jodar"));
  assert.equal(searchKey("DE-MIÑAUR"), searchKey("De   Minaur"));
  assert.equal(searchKey("O’Connell"), searchKey("Oconnell"));
  assert.equal(searchKey(""), "");
});

test("unnamed historical entries retain a searchable identifier", () => {
  assert.equal(directoryName({ player_id: "001", player_name: "" }), "Player 001");
  assert.equal(directoryName({ player_id: "002", player_name: "Jódar" }), "Jódar");
});
