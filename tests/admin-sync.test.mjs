import test from "node:test";
import assert from "node:assert/strict";
import { onRequest as admin } from "../functions/api/admin.js";

const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
  SUPABASE_ANON_KEY: "anon-key",
  ADMIN_EMAIL: "admin@example.com"
};

const teamId = "11111111-1111-4111-8111-111111111111";
const currentTeam = {
  status: "approved",
  team_name: "Old name",
  team_icon: "wolf",
  captain_nick: "Alpha",
  captain_class: "9a",
  player2_nick: "Bravo",
  player2_class: "9b",
  player3_nick: "Charlie",
  player3_class: "9v",
  reserve_nick: "",
  reserve_class: ""
};

function adminRequest(body) {
  return new Request("https://example.com/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer admin-token" },
    body: JSON.stringify(body)
  });
}

function reply(payload = null, status = 200) {
  return new Response(payload === null ? null : JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" }
  });
}

async function withFetch(handler, run) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    return await run();
  } finally {
    globalThis.fetch = original;
  }
}

test("editing a team updates the active bracket and completed archives", async () => {
  const patches = [];
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    const method = init.method || "GET";
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/teams?select=status") && method === "GET") return reply([currentTeam]);
    if (target.includes("/rest/v1/tournament_teams?select=id,tournament_id") && method === "GET") {
      return reply([
        { id: "entry-active", tournament_id: "tournament-1" },
        { id: "entry-archive", tournament_id: "tournament-0" }
      ]);
    }
    if (target.includes("/rest/v1/tournaments?select=id") && method === "GET") return reply([{ id: "tournament-1" }]);
    if (target.includes("/rest/v1/tournament_teams?") && method === "PATCH") {
      patches.push({ target, body: JSON.parse(init.body) });
      return reply(null, 204);
    }
    if (target.includes("/rest/v1/teams?") && method === "PATCH") return reply(null, 204);
    throw new Error(`Unexpected fetch: ${target} ${method}`);
  }, async () => {
    const response = await admin({ request: adminRequest({
      action: "update",
      id: teamId,
      patch: { team_name: "NEW NAME", player2_nick: "NewBravo" }
    }), env });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.synced, true);
    assert.equal(result.in_active_bracket, true);
    assert.equal(result.synced_entries, 2);
    assert.equal(result.synced_tournaments, 2);
    assert.equal(patches.length, 2);
    assert.ok(patches.some(item => item.target.includes("id=eq.entry-active")));
    assert.ok(patches.some(item => item.target.includes("id=eq.entry-archive")));
    for (const patch of patches) {
      assert.deepEqual(patch.body, {
        team_name: "NEW NAME",
        roster: [
          { role: "Капитан", nick: "Alpha", klass: "9a" },
          { role: "Игрок 2", nick: "NewBravo", klass: "9b" },
          { role: "Игрок 3", nick: "Charlie", klass: "9v" }
        ],
        team_icon: "wolf"
      });
    }
  });
});

test("editing a team updates a completed archive when no tournament is active", async () => {
  const patches = [];
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    const method = init.method || "GET";
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/teams?select=status") && method === "GET") return reply([currentTeam]);
    if (target.includes("/rest/v1/tournament_teams?select=id,tournament_id") && method === "GET") {
      return reply([{ id: "entry-archive", tournament_id: "tournament-0" }]);
    }
    if (target.includes("/rest/v1/tournaments?select=id") && method === "GET") return reply([]);
    if (target.includes("/rest/v1/tournament_teams?") && method === "PATCH") {
      patches.push({ target, body: JSON.parse(init.body) });
      return reply(null, 204);
    }
    if (target.includes("/rest/v1/teams?") && method === "PATCH") return reply(null, 204);
    throw new Error(`Unexpected fetch: ${target} ${method}`);
  }, async () => {
    const response = await admin({ request: adminRequest({
      action: "update",
      id: teamId,
      patch: { team_name: "spirit" }
    }), env });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.synced, true);
    assert.equal(result.in_active_bracket, false);
    assert.equal(result.synced_entries, 1);
    assert.equal(patches.length, 1);
    assert.ok(patches[0].target.includes("id=eq.entry-archive"));
    assert.equal(patches[0].body.team_name, "spirit");
  });
});

test("editing a team outside every bracket leaves snapshots untouched", async () => {
  const patches = [];
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    const method = init.method || "GET";
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/teams?select=status") && method === "GET") return reply([currentTeam]);
    if (target.includes("/rest/v1/tournament_teams?select=id,tournament_id") && method === "GET") return reply([]);
    if (target.includes("/rest/v1/tournament_teams?") && method === "PATCH") {
      patches.push(target);
      return reply(null, 204);
    }
    if (target.includes("/rest/v1/teams?") && method === "PATCH") return reply(null, 204);
    throw new Error(`Unexpected fetch: ${target} ${method}`);
  }, async () => {
    const response = await admin({ request: adminRequest({
      action: "update",
      id: teamId,
      patch: { team_name: "NEW NAME" }
    }), env });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.synced, false);
    assert.equal(result.in_active_bracket, false);
    assert.equal(patches.length, 0);
  });
});

test("sync_all refreshes every team across active and archived tournaments", async () => {
  const patches = [];
  let teamFetches = 0;
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    const method = init.method || "GET";
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/tournament_teams?select=id,source_team_id") && method === "GET") {
      return reply([
        { id: "entry-active", source_team_id: teamId },
        { id: "entry-archive", source_team_id: teamId }
      ]);
    }
    if (target.includes("/rest/v1/teams?select=") && method === "GET") {
      teamFetches += 1;
      return reply([{ ...currentTeam, team_name: "Fresh name" }]);
    }
    if (target.includes("/rest/v1/tournament_teams?") && method === "PATCH") {
      patches.push({ target, body: JSON.parse(init.body) });
      return reply(null, 204);
    }
    throw new Error(`Unexpected fetch: ${target} ${method}`);
  }, async () => {
    const response = await admin({ request: adminRequest({ action: "sync_all" }), env });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(result, { ok: true, synced: 2, total: 2 });
    assert.equal(teamFetches, 1);
    assert.equal(patches.length, 2);
    assert.ok(patches.some(item => item.target.includes("id=eq.entry-active")));
    assert.ok(patches.some(item => item.target.includes("id=eq.entry-archive")));
    for (const patch of patches) {
      assert.equal(patch.body.team_name, "Fresh name");
      assert.equal(patch.body.team_icon, "wolf");
    }
  });
});
