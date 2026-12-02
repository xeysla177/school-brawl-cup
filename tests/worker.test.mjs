import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  ADMIN_EMAIL: "organizer@example.com"
};

test("Worker routes /api/config to the config handler", async () => {
  const response = await worker.fetch(
    new Request("https://example.com/api/config"),
    {
      ...env,
      ASSETS: {
        fetch: () => new Response("asset", { status: 200 })
      }
    },
    {}
  );

  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.supabaseUrl, env.SUPABASE_URL);
  assert.equal(payload.supabaseAnonKey, "anon");
});

test("Worker sends non-API requests to static assets", async () => {
  let requested;
  const response = await worker.fetch(
    new Request("https://example.com/teams.html"),
    {
      ASSETS: {
        fetch: (request) => {
          requested = request.url;
          return new Response("teams", { status: 200 });
        }
      }
    },
    {}
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "teams");
  assert.equal(requested, "https://example.com/teams.html");
});
