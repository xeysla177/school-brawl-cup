import { onRequest as config } from "./functions/api/config.js";
import { onRequest as health } from "./functions/api/health.js";
import { onRequest as status } from "./functions/api/status.js";
import { onRequest as teams } from "./functions/api/teams.js";
import { onRequest as register } from "./functions/api/register.js";
import { onRequest as admin } from "./functions/api/admin.js";
import { onRequest as tournament } from "./functions/api/tournament.js";
import { onRequest as tournamentAdmin } from "./functions/api/tournament-admin.js";

const API_ROUTES = new Map([
  ["/api/config", config],
  ["/api/health", health],
  ["/api/status", status],
  ["/api/teams", teams],
  ["/api/register", register],
  ["/api/admin", admin],
  ["/api/tournament", tournament],
  ["/api/tournament-admin", tournamentAdmin]
]);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
    const handler = API_ROUTES.get(pathname);

    if (handler) {
      return handler({ request, env, ctx, params: {}, next: () => env.ASSETS.fetch(request) });
    }

    return env.ASSETS.fetch(request);
  }
};
