import test from "node:test";
import assert from "node:assert/strict";
import { onRequest as config } from "../functions/api/config.js";
import { onRequest as admin } from "../functions/api/admin.js";
import { onRequest as teams } from "../functions/api/teams.js";
import { onRequest as register } from "../functions/api/register.js";

const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  ADMIN_EMAIL: "organizer@example.com"
};

test("Cloudflare config endpoint returns Supabase URL and anon key", async () => {
  const response = await config({
    request: new Request("https://example.com/api/config"),
    env
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.supabaseUrl, env.SUPABASE_URL);
  assert.equal(payload.supabaseAnonKey, "anon");
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("Cloudflare admin endpoint rejects a request without a token", async () => {
  const response = await admin({
    request: new Request("https://example.com/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "list" })
    }),
    env
  });
  assert.equal(response.status, 401);
  const payload = await response.json();
  assert.match(payload.error, /Доступ запрещён/);
});

test("Cloudflare teams endpoint reads public teams from Supabase", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify([{ team_number: 1, team_name: "STAR FORCE" }]), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };
  try {
    const response = await teams({
      request: new Request("https://example.com/api/teams"),
      env
    });
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.deepEqual(payload.teams, [{ team_number: 1, team_name: "STAR FORCE" }]);
    assert.match(calls[0].url, /\/rest\/v1\/teams\?/);
    assert.match(calls[0].url, /is_public=eq\.true/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Cloudflare register endpoint validates before touching the database", async () => {
  const response = await register({
    request: new Request("https://example.com/api/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ team_name: "X" })
    }),
    env
  });
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.match(payload.error, /Заполните все обязательные поля/);
});
