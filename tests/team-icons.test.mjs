import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEAM_ICON_CATALOG, TEAM_ICON_IDS, isTeamIcon, normalizeTeamIcon } from "../shared/team-icons.js";
import "../js/team-icons.js";

const frontend = globalThis.SBCTeamIcons;

test("frontend and backend emblem catalogs stay in sync", () => {
  assert.ok(frontend, "frontend icon module should initialise");
  assert.deepEqual(
    frontend.TEAM_ICONS.map(({ id, label, color }) => ({ id, label, color })),
    TEAM_ICON_CATALOG.map(({ id, label, color }) => ({ id, label, color }))
  );
  assert.deepEqual(frontend.TEAM_ICON_IDS, [...TEAM_ICON_IDS]);
});

test("server-side helpers accept only catalog emblems", () => {
  for (const id of TEAM_ICON_IDS) assert.equal(isTeamIcon(id), true);
  assert.equal(isTeamIcon("not-real"), false);
  assert.equal(isTeamIcon(null), false);
  assert.equal(normalizeTeamIcon("wolf"), "wolf");
  assert.equal(normalizeTeamIcon(" not-real "), null);
  assert.equal(normalizeTeamIcon(""), null);
});

test("frontend falls back to a deterministic emblem by team number", () => {
  assert.equal(frontend.iconFor({ team_icon: "dragon" }).id, "dragon");
  assert.equal(frontend.iconFor({ team_number: 1 }).id, TEAM_ICON_CATALOG[0].id);
  assert.equal(frontend.iconFor({ team_number: 2 }).id, TEAM_ICON_CATALOG[1].id);
  assert.equal(frontend.iconFor({ team_icon: "not-real", team_number: 3 }).id, TEAM_ICON_CATALOG[2].id);
});

test("every team page loads the emblem module after common.js", () => {
  for (const page of ["index.html", "teams.html", "register.html", "tournament.html", "admin.html"]) {
    const html = readFileSync(new URL(`../${page}`, import.meta.url), "utf8");
    const common = html.indexOf('src="js/common.js"');
    const icons = html.indexOf('src="js/team-icons.js"');
    assert.ok(common >= 0, `${page} should load common.js`);
    assert.ok(icons > common, `${page} should load team-icons.js after common.js`);
  }
});

test("registration and admin expose the emblem controls", () => {
  const register = readFileSync(new URL("../register.html", import.meta.url), "utf8");
  const admin = readFileSync(new URL("../js/admin.js", import.meta.url), "utf8");
  const registration = readFileSync(new URL("../js/registration.js", import.meta.url), "utf8");
  assert.match(register, /id="emblem-picker"/);
  assert.match(register, /id="random-name"/);
  assert.match(register, /id="team-preview"/);
  assert.match(registration, /iconPickerHTML/);
  assert.match(registration, /team_icon/);
  assert.match(admin, /iconPickerHTML/);
  assert.match(admin, /teamIconHTML/);
  const theme = readFileSync(new URL("../css/theme.css", import.meta.url), "utf8");
  assert.match(theme, /\.emblem-picker/);
  assert.match(theme, /\.team-emblem/);
});
