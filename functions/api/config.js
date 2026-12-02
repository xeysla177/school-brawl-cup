import { json, getEnv } from "../../shared/lib.js";

export async function onRequest({ env: runtimeEnv }) {
  try {
    const env = getEnv(runtimeEnv);
    return json(200, { supabaseUrl: env.url, supabaseAnonKey: env.anonKey });
  } catch (error) {
    console.error("Config function error:", error);
    return json(503, { error: "Сайт ещё не настроен организатором. Попробуйте позже." });
  }
}
