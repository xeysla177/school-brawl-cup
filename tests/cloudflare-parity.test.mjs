import test from "node:test";
import assert from "node:assert/strict";
import * as netlify from "../netlify/functions/_tournament.mjs";
import * as cloudflare from "../shared/tournament.js";
import { validateTeam as validateNetlify } from "../netlify/functions/_lib.mjs";
import { validateTeam as validateCloudflare, sha256Hex } from "../shared/lib.js";

const counts = [2, 3, 5, 6, 7, 8, 9, 13, 16];

function normalizeMatches(matches) {
  const ids = new Map(matches.map((match, index) => [match.id, `m${index + 1}`]));
  return matches.map((match) => ({
    tournament_id: match.tournament_id,
    round_number: match.round_number,
    match_number: match.match_number,
    team1_id: match.team1_id,
    team2_id: match.team2_id,
    winner_team_id: match.winner_team_id,
    score1: match.score1,
    score2: match.score2,
    mode: match.mode,
    map: match.map,
    selection_method: match.selection_method,
    status: match.status,
    next_match_id: match.next_match_id ? ids.get(match.next_match_id) : null,
    next_slot: match.next_slot
  }));
}

test("Cloudflare and Netlify tournament catalogs stay identical", () => {
  assert.deepEqual(cloudflare.RANKED_MAPS, netlify.RANKED_MAPS);
  assert.deepEqual(cloudflare.MAP_LABELS, netlify.MAP_LABELS);
});

test("Cloudflare and Netlify build identical team snapshots", () => {
  const team = {
    team_name: " Spirit ",
    captain_nick: " klayd ",
    captain_class: "9a",
    player2_nick: "4ebyrek",
    player2_class: "9a",
    player3_nick: "arishkwq",
    player3_class: "9a",
    reserve_nick: "reserve",
    reserve_class: "10a"
  };
  assert.deepEqual(cloudflare.buildRoster(team), netlify.buildRoster(team));
  assert.deepEqual(cloudflare.buildSnapshotPatch(team), netlify.buildSnapshotPatch(team));
});

for (const count of counts) {
  test(`Cloudflare bracket matches Netlify bracket for ${count} teams`, () => {
    const teams = Array.from({ length: count }, (_, i) => ({ id: `team-${i + 1}` }));
    const a = normalizeMatches(netlify.buildBracket("t1", teams));
    const b = normalizeMatches(cloudflare.buildBracket("t1", teams));
    assert.deepEqual(b, a);
  });
}

test("Cloudflare and Netlify placements agree", () => {
  const matches = [
    { round_number: 1, match_number: 1, status: "completed", team1_id: "a", team2_id: "b", winner_team_id: "a" },
    { round_number: 1, match_number: 2, status: "completed", team1_id: "c", team2_id: "d", winner_team_id: "d" },
    { round_number: 2, match_number: 1, status: "completed", team1_id: "a", team2_id: "d", winner_team_id: "d" },
    { round_number: 2, match_number: 2, status: "completed", team1_id: "b", team2_id: "c", winner_team_id: "c" }
  ];
  assert.deepEqual(cloudflare.getPlacements(matches), netlify.getPlacements(matches));
});

test("Cloudflare and Netlify team validation agree", () => {
  const cases = [
    {
      team_name: "STAR FORCE",
      captain_nick: "Alpha", captain_class: "8А",
      player2_nick: "Bravo", player2_class: "8Б",
      player3_nick: "Charlie", player3_class: "9А",
      reserve_nick: "", reserve_class: "",
      submission_token: "123e4567-e89b-42d3-a456-426614174000"
    },
    { team_name: "X" },
    {
      team_name: "STAR FORCE",
      captain_nick: "Alpha", captain_class: "8А",
      player2_nick: "Bravo", player2_class: "8Б",
      player3_nick: "Charlie", player3_class: "9А",
      reserve_nick: "Sub", reserve_class: "",
      submission_token: "123e4567-e89b-42d3-a456-426614174000"
    }
  ];
  for (const input of cases) {
    assert.deepEqual(validateCloudflare(input), validateNetlify(input));
  }
});

test("Cloudflare SHA-256 helper returns a deterministic hex digest", async () => {
  const digest = await sha256Hex("127.0.0.1");
  assert.equal(digest, "12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0");
  assert.equal(digest, await sha256Hex("127.0.0.1"));
});
