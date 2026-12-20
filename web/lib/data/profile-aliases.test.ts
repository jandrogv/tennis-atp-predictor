import assert from "node:assert/strict";
import test from "node:test";
import { isProfilePlayer, resolvePlayerProfile } from "../routes.ts";

test("the participant and predicted winner can refer to either ID without changing sides", () => {
  const primary = { player_id: "1", profile_aliases: "20" };
  assert.equal(isProfilePlayer(primary, "20.0"), true);
  assert.equal(isProfilePlayer(primary, "1"), true);
  assert.equal(isProfilePlayer(primary, "2"), false);
  assert.equal(isProfilePlayer(primary, ""), false);
});

test("legacy profile links resolve only when a single replacement is published", () => {
  const primary = { player_id: "1", profile_aliases: "20|30" };
  const other = { player_id: "2", profile_aliases: "30" };
  const legacy = { player_id: "20" };
  assert.equal(resolvePlayerProfile([primary], "20.0"), primary);
  assert.equal(resolvePlayerProfile([primary, other], "30"), undefined);
  assert.equal(resolvePlayerProfile([primary, legacy], "20"), legacy);
  assert.equal(resolvePlayerProfile([legacy], "1"), undefined);
  assert.equal(resolvePlayerProfile([primary], ""), undefined);
});
