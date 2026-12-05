import {
  json, methodNotAllowed, getEnv, readJson, verifyAdmin,
  supabaseRequest, cleanText, adminError
} from "../../shared/lib.js";
import { buildSnapshotPatch } from "../../shared/tournament.js";
import { isTeamIcon } from "../../shared/team-icons.js";

const EDITABLE_TEXT = {
  team_name: 32,
  captain_nick: 24, captain_class: 12,
  player2_nick: 24, player2_class: 12,
  player3_nick: 24, player3_class: 12,
  reserve_nick: 24, reserve_class: 12
};

const TEAM_COLUMNS = "team_name,team_icon,captain_nick,captain_class,player2_nick,player2_class,player3_nick,player3_class,reserve_nick,reserve_class";

async function activeTournamentId(env) {
  const rows = await supabaseRequest(
    "tournaments?select=id&status=eq.active&order=created_at.desc&limit=1",
    { env }
  );
  return rows?.[0]?.id || null;
}

// A team can appear in several brackets: the active tournament and any number
// of completed archives. All of them reference the same source team, so an
// edit has to update every snapshot, not just the active one.
async function teamSnapshotEntries(teamId, env) {
  const rows = await supabaseRequest(
    `tournament_teams?select=id,tournament_id&source_team_id=eq.${encodeURIComponent(teamId)}`,
    { env }
  );
  return rows || [];
}

async function syncTeamSnapshot(team, env, write = true) {
  const entries = await teamSnapshotEntries(team.id, env);
  if (!entries.length) return { synced: false, inActiveBracket: false, tournaments: 0, entries: 0 };

  const activeId = await activeTournamentId(env);
  const inActiveBracket = Boolean(activeId) &&
    entries.some(entry => entry.tournament_id === activeId);

  if (write) {
    const body = buildSnapshotPatch(team);
    for (const entry of entries) {
      await supabaseRequest(`tournament_teams?id=eq.${encodeURIComponent(entry.id)}`, {
        method: "PATCH",
        body,
        prefer: "return=minimal",
        env
      });
    }
  }

  return {
    synced: write,
    inActiveBracket,
    tournaments: new Set(entries.map(entry => entry.tournament_id)).size,
    entries: entries.length
  };
}

async function syncAllSnapshots(env) {
  const entries = await supabaseRequest(
    "tournament_teams?select=id,source_team_id&source_team_id=not.is.null",
    { env }
  ) || [];
  const teams = new Map();
  let synced = 0;

  for (const entry of entries) {
    if (!entry.source_team_id) continue;
    if (!teams.has(entry.source_team_id)) {
      const rows = await supabaseRequest(
        `teams?select=${TEAM_COLUMNS}&id=eq.${encodeURIComponent(entry.source_team_id)}&limit=1`,
        { env }
      );
      teams.set(entry.source_team_id, rows?.[0] || null);
    }
    const team = teams.get(entry.source_team_id);
    if (!team) continue;
    await supabaseRequest(`tournament_teams?id=eq.${encodeURIComponent(entry.id)}`, {
      method: "PATCH",
      body: buildSnapshotPatch(team),
      prefer: "return=minimal",
      env
    });
    synced += 1;
  }
  return { synced, total: entries.length };
}

export async function onRequest({ request, env: runtimeEnv }) {
  if (request.method !== "POST") return methodNotAllowed("POST");
  try {
    const env = getEnv(runtimeEnv);
    if (!(await verifyAdmin(request, env))) return json(401, { error: "Доступ запрещён. Войдите под учётной записью организатора." });

    const body = await readJson(request);
    if (!body || typeof body.action !== "string") return json(400, { error: "Некорректная команда панели." });

    if (body.action === "list") {
      const rows = await supabaseRequest("teams?select=*&order=created_at.desc", { env });
      return json(200, { teams: rows || [] });
    }

    if (body.action === "settings") {
      const rows = await supabaseRequest("tournament_settings?select=id,registration_open&id=eq.1&limit=1", { env });
      return json(200, { settings: rows?.[0] || { id: 1, registration_open: true } });
    }

    if (body.action === "set_registration") {
      if (typeof body.open !== "boolean") return json(400, { error: "Укажите статус регистрации." });
      await supabaseRequest("tournament_settings?id=eq.1", {
        method: "PATCH", body: { registration_open: body.open, updated_at: new Date().toISOString() },
        prefer: "return=minimal", env
      });
      return json(200, { ok: true });
    }

    if (body.action === "sync_all") {
      const result = await syncAllSnapshots(env);
      return json(200, { ok: true, ...result });
    }

    if (body.action === "update") {
      const id = cleanText(body.id, 50);
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(400, { error: "Не найдена выбранная команда." });
      if (!body.patch || typeof body.patch !== "object" || Array.isArray(body.patch)) return json(400, { error: "Нет данных для изменения." });
      const patch = {};
      for (const [key, max] of Object.entries(EDITABLE_TEXT)) {
        if (Object.hasOwn(body.patch, key)) patch[key] = cleanText(body.patch[key], max);
      }
      if (Object.hasOwn(body.patch, "status")) {
        if (!["pending", "approved", "rejected"].includes(body.patch.status)) return json(400, { error: "Недопустимый статус заявки." });
        patch.status = body.patch.status;
      }
      if (Object.hasOwn(body.patch, "is_public")) {
        if (typeof body.patch.is_public !== "boolean") return json(400, { error: "Недопустимое значение публикации." });
        patch.is_public = body.patch.is_public;
      }
      if (Object.hasOwn(body.patch, "team_icon")) {
        const icon = String(body.patch.team_icon || "").trim();
        if (icon && !isTeamIcon(icon)) return json(400, { error: "Выберите эмблему из предложенного набора." });
        patch.team_icon = icon || null;
      }
      if (Object.keys(patch).length === 0) return json(400, { error: "Нет данных для изменения." });
      const currentRows = await supabaseRequest(
        `teams?select=status,team_icon,${Object.keys(EDITABLE_TEXT).join(",")}&id=eq.${encodeURIComponent(id)}&limit=1`,
        { env }
      );
      const current = currentRows?.[0];
      if (!current) return json(404, { error: "Эта заявка уже не существует." });
      const merged = { ...current, ...patch };
      const requiredFields = ["team_name", "captain_nick", "captain_class", "player2_nick", "player2_class", "player3_nick", "player3_class"];
      if (requiredFields.some((key) => !String(merged[key] || "").trim())) {
        return json(400, { error: "Название команды, ники и классы трёх основных игроков нельзя оставлять пустыми." });
      }
      if (String(merged.team_name).length < 2) return json(400, { error: "Название команды должно содержать хотя бы 2 символа." });
      if (Boolean(String(merged.reserve_nick || "").trim()) !== Boolean(String(merged.reserve_class || "").trim())) {
        return json(400, { error: "Для запасного игрока укажите и ник, и класс — либо очистите оба поля." });
      }
      if (patch.status && patch.status !== "approved") patch.is_public = false;
      const effectiveStatus = patch.status || current.status;
      if (patch.is_public === true && effectiveStatus !== "approved") {
        return json(400, { error: "Сначала подтвердите заявку, затем публикуйте её." });
      }
      const textChanged = Object.hasOwn(patch, "team_icon") ||
        Object.keys(EDITABLE_TEXT).some((key) => Object.hasOwn(patch, key));
      await supabaseRequest(`teams?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH", body: patch, prefer: "return=minimal", env
      });
      const sync = await syncTeamSnapshot({ ...merged, id }, env, textChanged);
      return json(200, {
        ok: true,
        synced: sync.synced,
        in_active_bracket: sync.inActiveBracket,
        synced_entries: sync.entries,
        synced_tournaments: sync.tournaments
      });
    }

    if (body.action === "delete") {
      const id = cleanText(body.id, 50);
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(400, { error: "Не найдена выбранная команда." });
      await supabaseRequest(`teams?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", prefer: "return=minimal", env });
      return json(200, { ok: true });
    }

    return json(400, { error: "Неизвестная команда панели." });
  } catch (error) {
    return adminError(error);
  }
}
