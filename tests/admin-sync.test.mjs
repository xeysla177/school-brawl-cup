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

function ok(data) {
  return { ok: true, status: 200, json: async () => data };
}

test("editing a team updates only the active bracket snapshot", async () => {
  const patches = [];
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/teams?select=status") && init.method !== "PATCH") return reply([currentTeam]);
    if (target.includes("/rest/v1/tournaments?select=id")) return reply([{ id: "tournament-1" }]);
    if (target.includes("/rest/v1/tournament_teams?select=id")) return reply([{ id: "entry-1" }]);
    if (target.includes("/rest/v1/tournament_teams?")) {
      patches.push({ target, body: JSON.parse(init.body) });
      return reply(null, 204);
    }
    if (target.includes("/rest/v1/teams?")) return reply(null, 204);
    throw new Error(`Unexpected fetch: ${target} ${init.method || "GET"}`);
  }, async () => {
    const response = await admin({ request: adminRequest({
      action: "update",
      id: teamId,
      patch: { team_name: "NEW NAME", captain_nick: "NewAlpha" }
    }), env });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.synced, true);
    assert.equal(result.in_active_bracket, true);
    assert.equal(patches.length, 1);
    assert.deepEqual(patches[0].body, {
      team_name: "NEW NAME",
      roster: [
        { role: "Капитан", nick: "NewAlpha", klass: "9a" },
        { role: "Игрок 2", nick: "Bravo", klass: "9b" },
        { role: "Игрок 3", nick: "Charlie", klass: "9v" }
      ],
      team_icon: "wolf"
    });
    assert.ok(patches[0].target.includes("id=eq.entry-1"));
  });
});

test("editing a team without an active tournament reports no sync", async () => {
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/teams?select=status") && init.method !== "PATCH") return reply([currentTeam]);
    if (target.includes("/rest/v1/tournaments?select=id")) return reply([]);
    if (target.includes("/rest/v1/teams?")) return reply(null, 204);
    throw new Error(`Unexpected fetch: ${target} ${init.method || "GET"}`);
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
  });
});

test("sync_all refreshes every team in the active tournament", async () => {
  const patches = [];
  await withFetch(async (url, init = {}) => {
    const target = String(url);
    if (target.includes("/auth/v1/user")) return reply({ email: "admin@example.com" });
    if (target.includes("/rest/v1/tournaments?select=id")) return reply([{ id: "tournament-1" }]);
    if (target.includes("/rest/v1/tournament_teams?select=id,source_team_id")) {
      return reply([{ id: "entry-1", source_team_id: teamId }]);
    }
    if (target.includes("/rest/v1/teams?select=")) return reply([{ ...currentTeam, team_name: "Fresh name" }]);
    if (target.includes("/rest/v1/tournament_teams?")) {
      patches.push(JSON.parse(init.body));
      return reply(null, 204);
    }
    throw new Error(`Unexpected fetch: ${target} ${init.method || "GET"}`);
  }, async () => {
    const response = await admin({ request: adminRequest({ action: "sync_all" }), env });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(result, { ok: true, synced: 1, total: 1 });
    assert.equal(patches.length, 1);
    assert.equal(patches[0].team_name, "Fresh name");
    assert.equal(patches[0].team_icon, "wolf");
  });
});
