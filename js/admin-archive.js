document.addEventListener("DOMContentLoaded", () => {
  const { API, $, escapeHTML, teamIconHTML } = window.SBC;
  const root = $("#admin-archive-list");
  if (!root) return;

  const dateText = value => value
    ? new Date(value).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short" })
    : "дата не указана";
  let token = null;
  let loaded = false;

  function card(item) {
    const tournament = item.tournament || {};
    const teams = item.teams || [];
    const placements = item.placements || {};
    const teamOf = id => teams.find(team => team.id === id);
    const medal = (id, emoji) => {
      const team = teamOf(id);
      if (!team) return "";
      return `<span>${emoji} ${teamIconHTML(team, "xs")} ${escapeHTML(team.team_name)}</span>`;
    };
    const medals = [
      medal(placements.first, "🥇"),
      medal(placements.second, "🥈"),
      ...(placements.third || []).map(id => medal(id, "🥉"))
    ].filter(Boolean).join("");

    return `<article class="archive-card">
      <div class="archive-card-head"><div><span class="eyebrow">${escapeHTML(tournament.status || "completed")}</span><h4>${escapeHTML(tournament.name || "Турнир")}</h4></div><small>${escapeHTML(dateText(tournament.completed_at || tournament.starts_at))}</small></div>
      <div class="archive-facts"><span><b>${teams.length}</b> команд в сетке</span><span>${escapeHTML(tournament.venue || "Место не указано")}</span></div>
      <div class="archive-medals">${medals || "<span>Призёры не определены</span>"}</div>
      <a class="admin-action" href="tournament.html">Открыть архив на сайте →</a>
    </article>`;
  }

  async function load() {
    if (!token) return;
    loaded = true;
    root.innerHTML = '<div class="empty-state">Загружаем архив…</div>';
    try {
      const response = await fetch(`${API}/tournament?history=1`, { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Не удалось загрузить архив.");
      const history = data.history || [];
      root.innerHTML = history.length
        ? `<div class="archive-list">${history.map(card).join("")}</div>`
        : '<div class="empty-state">Завершённых турниров пока нет. Архив появится после окончания турнира.</div>';
    } catch (error) {
      loaded = false;
      root.innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
    }
  }

  window.addEventListener("sbc:admin-auth", event => {
    token = event.detail?.token || null;
    if (!token) {
      loaded = false;
      root.innerHTML = '<div class="empty-state">Войдите, чтобы посмотреть архив.</div>';
    }
  });

  window.addEventListener("sbc:admin-tab", event => {
    if (event.detail?.tab === "archive" && token && !loaded) load();
  });
});
