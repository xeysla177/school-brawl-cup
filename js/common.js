(() => {
  // Cloudflare Pages Functions live at /api/*. Netlify rewrites /api/* to its
  // functions in netlify.toml, so the same frontend works on both hosts.
  const API = "/api";
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

  const MAP_LABELS = {
    "Double Swoosh": "Вжух-вжух", "Gem Fort": "Кристальный форт",
    "Hard Rock Mine": "Роковая шахта", "Undermine": "Подрыв",
    "Bridge Too Far": "Взятие моста", "Hot Potato": "Горячая кукуруза",
    "Kaboom Canyon": "Пороховой каньон", "Safe Zone": "Надёжное укрытие",
    "Dry Season": "Засуха", "Hideout": "Укрытие",
    "Layer Cake": "Кремовый торт", "Shooting Star": "Падающая звезда",
    "Center Stage": "В центре внимания", "Pinball Dreams": "Пинбол",
    "Sneaky Fields": "Зловредные поля", "Triple Dribble": "Трипл-дриблинг",
    "Dueling Beetles": "Муравьиные бега", "Open Business": "Открыто!",
    "Parallel Plays": "Параллельная игра", "Ring of Fire": "Огненное кольцо",
    "Belle's Rock": "Живописный утёс", "Flaring Phoenix": "Пылающий феникс",
    "New Horizons": "Новые горизонты", "Out in the Open": "В чистом поле"
  };
  const MAPS = {
    "Захват кристаллов": ["Double Swoosh", "Gem Fort", "Hard Rock Mine", "Undermine"],
    "Ограбление": ["Bridge Too Far", "Hot Potato", "Kaboom Canyon", "Safe Zone"],
    "Награда за поимку": ["Dry Season", "Hideout", "Layer Cake", "Shooting Star"],
    "Броулбол": ["Center Stage", "Pinball Dreams", "Sneaky Fields", "Triple Dribble"],
    "Горячая зона": ["Dueling Beetles", "Open Business", "Parallel Plays", "Ring of Fire"],
    "Нокаут": ["Belle's Rock", "Flaring Phoenix", "New Horizons", "Out in the Open"]
  };
  const mapLabel = (map) => MAP_LABELS[map] || map || "";

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${API}/${path}`, {
        ...options,
        headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) }
      });
    } catch {
      throw new Error("Не удалось связаться с сервером. Проверьте подключение к интернету.");
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `Ошибка сервера (${response.status}).`);
    return payload;
  }

  function setMessage(element, message, type = "") {
    if (!element) return;
    element.textContent = message;
    element.className = `form-message${type ? ` ${type}` : ""}`;
  }

  function rosterEntries(team) {
    const entries = [
      { nick: team.captain_nick, klass: team.captain_class, role: "Капитан" },
      { nick: team.player2_nick, klass: team.player2_class, role: "Игрок 2" },
      { nick: team.player3_nick, klass: team.player3_class, role: "Игрок 3" }
    ];
    if (team.reserve_nick) entries.push({ nick: team.reserve_nick, klass: team.reserve_class, role: "Запасной", reserve: true });
    return entries;
  }

  function teamCard(team) {
    const entries = rosterEntries(team).map((player) => `
      <div class="roster-person${player.reserve ? " reserve-person" : ""}">
        <span class="person-nick">${escapeHTML(player.nick)}${player.role === "Капитан" ? " · капитан" : ""}</span>
        <span class="person-class">${escapeHTML(player.klass)}</span>
      </div>`).join("");
    const icon = typeof window.SBC?.teamIconHTML === "function"
      ? window.SBC.teamIconHTML(team, "md")
      : "";
    return `<article class="team-card">
      <div class="team-card-top"><div class="team-card-id">${icon}<span class="team-number">TEAM №${escapeHTML(team.team_number)}</span></div><span class="team-badge">ПОДТВЕРЖДЕНА</span></div>
      <h3>${escapeHTML(team.team_name)}</h3>
      <div class="roster-list">${entries}</div>
      <div class="team-meta"><span>${team.reserve_nick ? "3 + 1 ЗАПАСНОЙ" : "3 ОСНОВНЫХ ИГРОКА"}</span><span>SBC · 2026</span></div>
    </article>`;
  }

  function initMenu() {
    const toggle = $(".menu-toggle");
    const nav = $(".main-nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  function initYear() {
    const year = $("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  window.SBC = { API, $, escapeHTML, MAP_LABELS, MAPS, mapLabel, request, setMessage, rosterEntries, teamCard };
  document.addEventListener("DOMContentLoaded", () => { initMenu(); initYear(); });
})();
