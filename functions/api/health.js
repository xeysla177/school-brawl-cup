import { json } from "../../shared/lib.js";

export async function onRequest({ env }) {
  const keys = Object.keys(env || {}).filter((key) => !key.startsWith("CF_") && key !== "ASSETS");
  return json(200, {
    ok: true,
    keys,
    configured: {
      SUPABASE_URL: Boolean(env?.SUPABASE_URL),
      SUPABASE_ANON_KEY: Boolean(env?.SUPABASE_ANON_KEY),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(env?.SUPABASE_SERVICE_ROLE_KEY),
      ADMIN_EMAIL: Boolean(env?.ADMIN_EMAIL)
    }
  });
}
