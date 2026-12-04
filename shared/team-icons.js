// Canonical team emblem catalog. Keep ids/labels/colors in sync with
// js/team-icons.js — the parity test compares both catalogs.
export const TEAM_ICON_CATALOG = Object.freeze([
  { id: "lightning", label: "Молния", color: "#ffe04b" },
  { id: "wolf", label: "Волк", color: "#8ec5ff" },
  { id: "flame", label: "Пламя", color: "#ff7a3d" },
  { id: "skull", label: "Череп", color: "#e6e8f2" },
  { id: "crown", label: "Корона", color: "#ffd24a" },
  { id: "shield", label: "Щит", color: "#7ee0c8" },
  { id: "rocket", label: "Ракета", color: "#ff8ad4" },
  { id: "ghost", label: "Призрак", color: "#b79cff" },
  { id: "tiger", label: "Тигр", color: "#ffb347" },
  { id: "dragon", label: "Дракон", color: "#66e0ff" },
  { id: "star", label: "Звезда", color: "#ffe66a" },
  { id: "comet", label: "Комета", color: "#9dffce" }
]);

export const TEAM_ICON_IDS = Object.freeze(TEAM_ICON_CATALOG.map(icon => icon.id));

const TEAM_ICON_SET = new Set(TEAM_ICON_IDS);

export function isTeamIcon(value) {
  return TEAM_ICON_SET.has(String(value ?? ""));
}

export function normalizeTeamIcon(value) {
  const id = String(value ?? "").trim();
  return TEAM_ICON_SET.has(id) ? id : null;
}
