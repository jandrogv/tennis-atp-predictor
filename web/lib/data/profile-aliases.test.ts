import assert from "node:assert/strict";
import test from "node:test";
import { isProfilePlayer, rankingProfileIds, resolvePlayerProfile } from "../routes.ts";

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

test("ranking links require a profile or unique alias, even across different weeks", () => {
  const rankings = ["1", "2.0", "2", "3", "4", "5", "6", "nan", ""].map(player_id => ({ player_id }));
  const profiles = [
    { player_id: "1", profile_aliases: "2|3|4" },
    { player_id: "7", profile_aliases: "3|4" },
    { player_id: "4" },
    { player_id: "5.0" }
  ];
  assert.deepEqual(rankingProfileIds(rankings, profiles), ["1", "2", "4", "5"]);
  assert.deepEqual(rankingProfileIds(rankings, []), []);
});
