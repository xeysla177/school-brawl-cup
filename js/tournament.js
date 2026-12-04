document.addEventListener("DOMContentLoaded", () => {
  const { API, $, escapeHTML, bracketHTML, teamIconHTML } = window.SBC;
  const activeView = $("#active-view");
  const placeView = $("#place-view");
  const historyView = $("#history-view");
  const activeRoot = $("#active-tournament");
  const placeRoot = $("#place-time-info");
  const historyRoot = $("#history-list");
  let activeLoaded = false;
  let historyLoaded = false;
  let activeData = null;

  const dateText = value => value
    ? new Date(value).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short" })
    : "Пока не указано";

  function rosterHTML(team) {
    const roster = Array.isArray(team.roster) ? team.roster : [];
    return `<div class="tournament-roster">${roster.map(player =>
      `<span><b>${escapeHTML(player.nick || "")}</b><small>${escapeHTML(player.klass || "")}</small></span>`
    ).join("")}</div>`;
  }

  function placeTimeHTML(data) {
    const tournament = data?.tournament;
    if (!tournament) {
      return '<div class="empty-state">Информация о месте и времени появится после создания турнира.</div>';
    }
    return `<section class="tournament-info-panel">
      <div class="eyebrow">ИНФОРМАЦИЯ ДЛЯ УЧАСТНИКОВ</div>
      <h2>${escapeHTML(tournament.name)}</h2>
      <div class="info-row"><span>МЕСТО ПРОВЕДЕНИЯ</span><b>${escapeHTML(tournament.venue || "Пока не указано")}</b></div>
      <div class="info-row"><span>ДАТА И ВРЕМЯ</span><b>${escapeHTML(dateText(tournament.starts_at))}</b></div>
      <div class="info-extra"><span>ДОПОЛНИТЕЛЬНАЯ ИНФОРМАЦИЯ</span>
        <p>${escapeHTML(tournament.details || "Дополнительной информации пока нет.")}</p>
      </div>
    </section>`;
  }

  function tournamentHTML(data, archived = false) {
    const tournament = data.tournament;
    const teams = data.teams || [];
    if (!tournament) return '<div class="empty-state">Сейчас активного турнира нет. Следи за обновлениями!</div>';

    const champion = teams.find(team => team.id === tournament.champion_team_id);
    return `<div class="tournament-summary">
      <div>
        <div class="eyebrow">${archived ? "АРХИВ ТУРНИРА" : "АКТИВНЫЙ ТУРНИР"}</div>
        <h2>${escapeHTML(tournament.name)}</h2>
        <p>${escapeHTML(tournament.venue || "Место проведения уточняется")}</p>
        <p class="tournament-date">${escapeHTML(dateText(tournament.starts_at))}</p>
      </div>
      ${champion
        ? `<div class="champion-card"><span>🏆 ЧЕМПИОН</span><div class="champion-team">${teamIconHTML(champion, "sm")}<b>${escapeHTML(champion.team_name)}</b></div></div>`
        : `<div class="tournament-live-state">${archived ? "ЗАВЕРШЁН" : "ТУРНИР ИДЁТ"}</div>`}
    </div>
    ${bracketHTML(data)}
    ${archived ? placeTimeHTML(data) : ""}
    <section class="tournament-participants">
      <h3>УЧАСТНИКИ ТУРНИРА</h3>
      <div class="tournament-team-grid">${teams.map(team =>
        `<article class="tournament-team-card">
          <div class="tournament-team-head">${teamIconHTML(team, "sm")}<div><span>КОМАНДА №${escapeHTML(team.team_number)}</span><b>${escapeHTML(team.team_name)}</b></div></div>
          ${rosterHTML(team)}
        </article>`
      ).join("")}</div>
    </section>`;
  }

  async function loadActive() {
    activeRoot.innerHTML = '<div class="empty-state">Загружаем турнир…</div>';
    try {
      const response = await fetch(`${API}/tournament`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось загрузить турнир.");
      activeData = data.tournament ? data : null;
      activeRoot.innerHTML = tournamentHTML(data);
      placeRoot.innerHTML = placeTimeHTML(activeData);
      activeLoaded = true;
      if (typeof window.SBC?.redrawBrackets === "function") window.SBC.redrawBrackets();
    } catch (error) {
      activeRoot.innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
      placeRoot.innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
    }
  }

  async function loadHistory() {
    historyRoot.innerHTML = '<div class="empty-state">Загружаем историю…</div>';
    try {
      const response = await fetch(`${API}/tournament?history=1`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось загрузить историю.");
      const history = data.history || [];
      historyRoot.innerHTML = history.length
        ? history.map(item =>
          `<details class="history-item">
            <summary>
              <span><b>${escapeHTML(item.tournament.name)}</b>
              <small>${escapeHTML(dateText(item.tournament.completed_at || item.tournament.starts_at))}</small></span>
              <strong>Открыть архив ↓</strong>
            </summary>
            ${tournamentHTML(item, true)}
          </details>`
        ).join("")
        : '<div class="empty-state">Завершённых турниров пока нет.</div>';
      historyLoaded = true;
      if (typeof window.SBC?.redrawBrackets === "function") window.SBC.redrawBrackets();
    } catch (error) {
      historyRoot.innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
    }
  }

  document.querySelectorAll(".tournament-tab").forEach(button => {
    button.addEventListener("click", async () => {
      document.querySelectorAll(".tournament-tab").forEach(item =>
        item.classList.toggle("active", item === button)
      );
      const tab = button.dataset.tab;
      activeView.classList.toggle("hidden", tab !== "active");
      placeView.classList.toggle("hidden", tab !== "place");
      historyView.classList.toggle("hidden", tab !== "history");
      if (tab === "history" && !historyLoaded) await loadHistory();
      if ((tab === "active" || tab === "place") && !activeLoaded) await loadActive();
      if (typeof window.SBC?.redrawBrackets === "function") window.SBC.redrawBrackets();
    });
  });

  loadActive();
});
