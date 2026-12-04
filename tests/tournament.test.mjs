import test from "node:test";
import assert from "node:assert/strict";
import { buildBracket, getPlacements, RANKED_MAPS, MAP_LABELS, buildRoster, buildSnapshotPatch } from "../netlify/functions/_tournament.mjs";

const sampleTeam = {
  team_name: "Spirit",
  captain_nick: "qq | klayd",
  captain_class: "9a",
  player2_nick: "Ip | 4ebyrek",
  player2_class: "9a",
  player3_nick: "arishkwq",
  player3_class: "9a",
  reserve_nick: "",
  reserve_class: ""
};

test("roster snapshot is built from the current team fields", () => {
  assert.deepEqual(buildRoster(sampleTeam), [
    { role: "Капитан", nick: "qq | klayd", klass: "9a" },
    { role: "Игрок 2", nick: "Ip | 4ebyrek", klass: "9a" },
    { role: "Игрок 3", nick: "arishkwq", klass: "9a" }
  ]);
  assert.deepEqual(buildSnapshotPatch(sampleTeam), {
    team_name: "Spirit",
    roster: buildRoster(sampleTeam),
    team_icon: null
  });
});

test("snapshot keeps only a catalog emblem id", () => {
  assert.equal(buildSnapshotPatch({ ...sampleTeam, team_icon: "wolf" }).team_icon, "wolf");
  assert.equal(buildSnapshotPatch({ ...sampleTeam, team_icon: "not-real" }).team_icon, null);
  assert.equal(buildSnapshotPatch({ ...sampleTeam, team_icon: "" }).team_icon, null);
});

test("roster snapshot keeps a reserve only when both fields are set", () => {
  assert.equal(buildRoster({ ...sampleTeam, reserve_nick: "mo", reserve_class: "9b" }).length, 4);
  assert.equal(buildRoster({ ...sampleTeam, reserve_nick: "mo", reserve_class: "" }).length, 3);
});

function teams(count) {
  return Array.from({ length: count }, (_, i) => ({ id: `team-${i + 1}` }));
}

test("Ranked catalog contains six modes and 24 maps with Russian labels", () => {
  const maps = Object.values(RANKED_MAPS).flat();
  assert.equal(Object.keys(RANKED_MAPS).length, 6);
  assert.equal(maps.length, 24);
  assert.ok(maps.every(map => MAP_LABELS[map]));
  assert.equal(new Set(Object.values(MAP_LABELS)).size, 24);
});

test("map labels match the in-game Russian localisation", () => {
  const official = {
    "Double Swoosh": "Вжух-вжух", "Gem Fort": "Кристальный форт",
    "Hard Rock Mine": "Роковая шахта", "Undermine": "Подрыв",
    "Bridge Too Far": "Взятие моста", "Hot Potato": "Горячая кукуруза",
    "Kaboom Canyon": "Пороховой каньон", "Safe Zone": "Надёжное укрытие",
    "Dry Season": "Засуха", "Hideout": "Укрытие",
    "Layer Cake": "Кремовый торт", "Shooting Star": "Падающая звезда",
    "Center Stage": "В центре внимания", "Pinball Dreams": "Пинбол",
    "Sneaky Fields": "Зловредные поля", "Triple Dribble": "Трипл-дриблинг",
    "Dueling Beetles": "Муравьиные бега", "Open Business": "Открыто!",
    "Parallel Plays": "Параллельная игра", "Ring of Fire": "Огненное кольцо",
    "Belle's Rock": "Живописный утёс", "Flaring Phoenix": "Пылающий феникс",
    "New Horizons": "Новые горизонты", "Out in the Open": "В чистом поле"
  };
  assert.deepEqual({ ...MAP_LABELS }, official);
});

for (const count of [2, 3, 5, 6, 7, 8, 9, 13, 16]) {
  test(`bracket correctly places ${count} teams`, () => {
    const entries = teams(count);
    const matches = buildBracket("tournament-1", entries);
    const size = 2 ** Math.ceil(Math.log2(count));
    const firstRound = matches.filter(match => match.round_number === 1);
    const assigned = firstRound.flatMap(match => [match.team1_id, match.team2_id]).filter(Boolean);
    const bronzeCount = count >= 4 ? 1 : 0;

    assert.equal(matches.length, size - 1 + bronzeCount);
    assert.equal(firstRound.filter(match => match.status === "bye").length, size - count);
    assert.deepEqual(new Set(assigned), new Set(entries.map(team => team.id)));
    assert.equal(assigned.length, count);

    const finalRound = Math.log2(size);
    const bronze = matches.find(match => match.round_number === finalRound && match.match_number === 2);
    assert.equal(Boolean(bronze), count >= 4);
    if (bronze) {
      assert.equal(bronze.status, "pending");
      assert.equal(bronze.team1_id, null);
      assert.equal(bronze.team2_id, null);
      assert.equal(bronze.next_match_id, null);
    }

    for (const match of matches.filter(item => item.next_match_id)) {
      const target = matches.find(item => item.id === match.next_match_id);
      assert.ok(target);
      assert.ok([1, 2].includes(match.next_slot));
    }
  });
}

test("podium derives champion, runner-up and bronze-match winner", () => {
  const matches = [
    { round_number: 1, match_number: 1, status: "completed", team1_id: "a", team2_id: "b", winner_team_id: "a" },
    { round_number: 1, match_number: 2, status: "completed", team1_id: "c", team2_id: "d", winner_team_id: "d" },
    { round_number: 2, match_number: 1, status: "completed", team1_id: "a", team2_id: "d", winner_team_id: "d" },
    { round_number: 2, match_number: 2, status: "completed", team1_id: "b", team2_id: "c", winner_team_id: "c" }
  ];
  assert.deepEqual(getPlacements(matches), { first: "d", second: "a", third: ["c"] });
});

test("legacy archives keep shared third place", () => {
  const matches = [
    { round_number: 1, match_number: 1, status: "completed", team1_id: "a", team2_id: "b", winner_team_id: "a" },
    { round_number: 1, match_number: 2, status: "completed", team1_id: "c", team2_id: "d", winner_team_id: "d" },
    { round_number: 2, match_number: 1, status: "completed", team1_id: "a", team2_id: "d", winner_team_id: "d" }
  ];
  assert.deepEqual(getPlacements(matches), { first: "d", second: "a", third: ["b", "c"] });
});

test("three-team bracket records one third-place finisher without bronze match", () => {
  const matches = [
    { round_number: 1, match_number: 1, status: "bye", team1_id: "a", team2_id: null, winner_team_id: "a" },
    { round_number: 1, match_number: 2, status: "completed", team1_id: "b", team2_id: "c", winner_team_id: "b" },
    { round_number: 2, match_number: 1, status: "completed", team1_id: "a", team2_id: "b", winner_team_id: "a" }
  ];
  assert.deepEqual(getPlacements(matches), { first: "a", second: "b", third: ["c"] });
});
