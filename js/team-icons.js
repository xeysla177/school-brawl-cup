(() => {
  // Keep id/label/color in sync with shared/team-icons.js.
  const CATALOG = Object.freeze([
    {
      id: "lightning", label: "Молния", color: "#ffe04b",
      svg: '<path d="M13.2 2 4 13.4h5.7L8.4 22 20 10.1h-6.1L15.4 2h-2.2Z"/>'
    },
    {
      id: "wolf", label: "Волк", color: "#8ec5ff",
      svg: '<path d="M4 3.5 8.2 7h7.6L20 3.5l1.2 7.2-2.6 3.1.8 5.4-4.2 2.3-3.2-2.6-3.2 2.6-4.2-2.3.8-5.4-2.6-3.1L4 3.5Z"/><path fill="#0b0d19" d="M9 11.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm6 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"/><path fill="#0b0d19" d="M10.2 15.3h3.6l-1.8 2-1.8-2Z"/>'
    },
    {
      id: "flame", label: "Пламя", color: "#ff7a3d",
      svg: '<path d="M12.1 2c2.4 4.2 5.7 5.8 5.7 10a5.8 5.8 0 0 1-11.6 0c0-2.3 1-4.1 2.8-5.6-.2 2.2.6 3.6 1.7 4.4.2-3.4.1-5.9 1.4-8.8Z"/><path fill="#0b0d19" d="M12.2 12.1c1.3 1.5 2 2.5 2 3.9a2 2 0 0 1-4 0c0-1 .4-2 2-3.9Z"/>'
    },
    {
      id: "skull", label: "Череп", color: "#e6e8f2",
      svg: '<path d="M12 2.8a7.4 7.4 0 0 0-7.4 7.4c0 2.7 1.1 4.2 2.4 5.2v3.8h10v-3.8c1.3-1 2.4-2.5 2.4-5.2A7.4 7.4 0 0 0 12 2.8Z"/><path fill="#0b0d19" d="M8.9 9.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Zm6.2 0a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4ZM11 13.7h2l-1 1.8-1-1.8Z"/><path fill="#0b0d19" d="M9.5 17.1h1v2.1h-1zm4 0h1v2.1h-1z"/>'
    },
    {
      id: "crown", label: "Корона", color: "#ffd24a",
      svg: '<path d="M3 7.2 7.6 10 12 4l4.4 6L21 7.2l-2.2 11H5.2L3 7.2Z"/><path fill="#0b0d19" d="M7 15.5h10l.4 1.7H6.6L7 15.5Z"/>'
    },
    {
      id: "shield", label: "Щит", color: "#7ee0c8",
      svg: '<path d="M12 2 20 5.2v6.1c0 4.8-3.1 8.7-8 10.7-4.9-2-8-5.9-8-10.7V5.2L12 2Z"/><path fill="#0b0d19" d="m12 6.1 1.5 3.2 3.5.4-2.6 2.4.7 3.5-3.1-1.8-3.1 1.8.7-3.5L7 9.7l3.5-.4L12 6.1Z"/>'
    },
    {
      id: "rocket", label: "Ракета", color: "#ff8ad4",
      svg: '<path d="M14.4 2.5c3.4.2 6.6 3.4 6.9 6.8.3 3.5-3.7 8.8-7.4 10.9l-3.1-2.1-2.1-2.1C10.8 12.1 10.9 4.8 14.4 2.5Z"/><path fill="#0b0d19" d="M15.9 7.1a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8Z"/><path d="m8.2 15.7-3.7 1.4 1.4-3.7 2.3 2.3Zm1.1 1.1 1.5 1.5-3.6.8.6-3.8 1.5 1.5Z"/>'
    },
    {
      id: "ghost", label: "Призрак", color: "#b79cff",
      svg: '<path d="M4.6 21V10.3a7.4 7.4 0 0 1 14.8 0V21l-2.8-1.9-2.2 1.9-2.4-1.9L9.6 21l-2.2-1.9L4.6 21Z"/><path fill="#0b0d19" d="M8.8 9.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm6.4 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"/>'
    },
    {
      id: "tiger", label: "Тигр", color: "#ffb347",
      svg: '<path d="M4 3.5 8.2 7h7.6L20 3.5l.8 7.6A8.8 8.8 0 0 1 12 21a8.8 8.8 0 0 1-8.8-9.9L4 3.5Z"/><path fill="#0b0d19" d="M8.5 10.4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm7 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"/><path fill="#0b0d19" d="M10.2 14.2h3.6l-1.8 1.6-1.8-1.6Z"/><path fill="#0b0d19" d="M6.2 7.3 8.5 9h-3l.7-1.7Zm11.6 0 .7 1.7h-3l2.3-1.7Z"/>'
    },
    {
      id: "dragon", label: "Дракон", color: "#66e0ff",
      svg: '<path d="M3 5.5 9 8l3-5 3 5 6-2.5-2.6 6 2.6 6-6-2.5-3 5-3-5-6 2.5 2.6-6L3 5.5Z"/><path fill="#0b0d19" d="M9 10.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Zm6 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/><path fill="#0b0d19" d="M10.4 14.2h3.2L12 16l-1.6-1.8Z"/>'
    },
    {
      id: "star", label: "Звезда", color: "#ffe66a",
      svg: '<path d="m12 2.4 3 6.1 6.7 1-4.9 4.7 1.2 6.6-6-3.2-6 3.2 1.2-6.6L2.3 9.5l6.7-1 3-6.1Z"/>'
    },
    {
      id: "comet", label: "Комета", color: "#9dffce",
      svg: '<path d="M13.4 2.2a7.2 7.2 0 1 1-6.7 10.3L2 17.8l1.4-5.7 4.8-4.8a7.2 7.2 0 0 1 5.2-5.1Z"/><path fill="#0b0d19" d="M14.2 6.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2Z"/>'
    }
  ]);

  const BY_ID = new Map(CATALOG.map(icon => [icon.id, icon]));
  const NAMES = Object.freeze([
    "NEON WOLVES", "TITAN SQUAD", "STAR FORCE", "PHANTOM CREW",
    "ROCKET PUNKS", "SHADOW KINGS", "BLAZE RUNNERS", "IRON FALCONS",
    "NOVA STRIKE", "CRIMSON TIGERS", "FROST BYTE", "GOLDEN COMETS",
    "THUNDER CELL", "DARK MATTER", "PIXEL SHARKS", "LASER LIONS",
    "CYBER COBRAS", "MEGA MINERS", "VOID WALKERS", "BINARY BEASTS",
    "SOLAR FLARE", "TURBO TURTLES", "MAGMA MONKS", "HYPER HOUNDS",
    "STEEL DRAGONS", "COSMIC CRABS", "RAPID RAVENS", "BATTLE BADGERS",
    "GHOST GEARS", "ULTRA OTTERS"
  ]);

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function normalizeTeamIcon(value) {
    const id = String(value ?? "").trim();
    return BY_ID.has(id) ? id : null;
  }

  function fallbackIcon(team) {
    const number = Number(team?.team_number);
    if (Number.isFinite(number) && number > 0) {
      return CATALOG[(Math.floor(number) - 1) % CATALOG.length];
    }
    const name = String(team?.team_name || "");
    const hash = [...name].reduce((sum, char) => sum + char.codePointAt(0), 0);
    return CATALOG[hash % CATALOG.length];
  }

  function iconFor(team) {
    return BY_ID.get(normalizeTeamIcon(team?.team_icon)) || fallbackIcon(team);
  }

  function teamIconHTML(team, size = "md", extraClass = "") {
    const icon = iconFor(team);
    return `<span class="team-emblem team-emblem--${escapeHTML(size)}${extraClass ? ` ${escapeHTML(extraClass)}` : ""}" style="--emblem-color:${escapeHTML(icon.color)}" data-team-icon="${escapeHTML(icon.id)}" title="${escapeHTML(icon.label)}" aria-label="Эмблема: ${escapeHTML(icon.label)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icon.svg}</svg></span>`;
  }

  function iconPickerHTML(selected = "lightning", name = "team_icon") {
    const active = normalizeTeamIcon(selected) || CATALOG[0].id;
    return `<div class="emblem-picker" role="radiogroup" aria-label="Эмблема команды">${CATALOG.map(icon => `
      <label class="emblem-option" style="--emblem-color:${escapeHTML(icon.color)}" data-icon-id="${escapeHTML(icon.id)}">
        <input type="radio" name="${escapeHTML(name)}" value="${escapeHTML(icon.id)}" ${icon.id === active ? "checked" : ""}>
        <span class="emblem-swatch" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">${icon.svg}</svg></span>
        <small>${escapeHTML(icon.label)}</small>
      </label>`).join("")}</div>`;
  }

  function randomTeamName(current = "") {
    const pool = NAMES.filter(name => name !== String(current).trim().toUpperCase());
    const list = pool.length ? pool : NAMES;
    const random = new Uint32Array(1);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(random);
    const index = random[0] ? random[0] % list.length : Math.floor(Math.random() * list.length);
    return list[index];
  }

  function randomTeamIcon(current = "") {
    const normalized = normalizeTeamIcon(current);
    const pool = CATALOG.filter(icon => icon.id !== normalized);
    const list = pool.length ? pool : CATALOG;
    const index = Math.floor(Math.random() * list.length);
    return list[index].id;
  }

  const api = {
    TEAM_ICONS: CATALOG,
    TEAM_ICON_IDS: Object.freeze(CATALOG.map(icon => icon.id)),
    NAMES,
    normalizeTeamIcon,
    iconFor,
    teamIconHTML,
    iconPickerHTML,
    randomTeamName,
    randomTeamIcon
  };

  if (typeof window !== "undefined") {
    window.SBC = window.SBC || {};
    Object.assign(window.SBC, api);
  }
  if (typeof globalThis !== "undefined") {
    globalThis.SBCTeamIcons = api;
    globalThis.SBC = globalThis.SBC || {};
    Object.assign(globalThis.SBC, api);
  }
})();
