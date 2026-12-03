import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildBracket } from "../shared/tournament.js";
import "../js/bracket.js";

const bracket = globalThis.SBCBracket;

const teams = Array.from({ length: 8 }, (_, index) => ({
  id: `team-${index + 1}`,
  team_number: index + 1,
  team_name: index === 0 ? "Spirit <script>" : `Team ${index + 1}`,
  roster: [
    { role: "Капитан", nick: `captain-${index + 1}`, klass: "9a" },
    { role: "Игрок 2", nick: `player-${index + 1}`, klass: "9a" },
    { role: "Игрок 3", nick: `third-${index + 1}`, klass: "9a" }
  ]
}));

function snapshot() {
  const matches = buildBracket("tournament-1", teams.map(team => ({ id: team.id })));
  return {
    tournament: { id: "tournament-1", name: "SCHOOL BRAWL CUP" },
    teams,
    matches,
    placements: {
      first: "team-1",
      second: "team-2",
      third: ["team-3"]
    }
  };
}

test("shared bracket renderer builds three rounds and a bronze match", () => {
  const data = snapshot();
  const rounds = bracket.buildRounds(data.matches);
  assert.equal(rounds.finalRound, 3);
  assert.equal(rounds.rounds.length, 3);
  assert.ok(rounds.bronzeMatch);
  assert.equal(bracket.roundTitle(1, 3), "ЧЕТВЕРТЬФИНАЛ");
  assert.equal(bracket.roundTitle(2, 3), "ПОЛУФИНАЛ");
  assert.equal(bracket.roundTitle(3, 3), "ФИНАЛ");
});

test("public bracket markup contains connectors, podium and safe team names", () => {
  const html = bracket.bracketHTML(snapshot());
  assert.match(html, /esports-bracket/);
  assert.match(html, /bracket-links/);
  assert.match(html, /podium-first/);
  assert.match(html, /ЧЕМПИОН/);
  assert.match(html, /Spirit &lt;script&gt;/);
  assert.doesNotMatch(html, /Spirit <script>/);
  assert.match(html, /data-next="[^"]+"/);
  assert.match(html, /data-bronze-source="true"/);
  assert.match(html, /is-bronze/);
  assert.match(html, /МАТЧ ЗА 3-Е МЕСТО/);
  assert.match(html, /ИДЁТ МАТЧ|ОЖИДАЕТ|ЗАВЕРШЁН|ПРОХОД БЕЗ МАТЧА/);
});

test("two-team bracket has no bronze match", () => {
  const twoTeams = teams.slice(0, 2);
  const matches = buildBracket("tournament-2", twoTeams.map(team => ({ id: team.id })));
  const html = bracket.bracketHTML({ tournament: { id: "tournament-2" }, teams: twoTeams, matches, placements: null });
  assert.match(html, /ФИНАЛ/);
  assert.doesNotMatch(html, /is-bronze/);
  assert.doesNotMatch(html, /data-bronze-source/);
});

test("how-it-works page contains exactly six steps and navigation", () => {
  const html = readFileSync(new URL("../how-it-works.html", import.meta.url), "utf8");
  assert.equal((html.match(/class="how-step"/g) || []).length, 6);
  assert.match(html, /КАК <span>ПРОВОДИТСЯ<\/span> ТУРНИР/);
  assert.match(html, /href="register.html"/);
  assert.match(html, /href="tournament.html"/);
  assert.match(html, /css\/tournament.css/);
});

test("admin dashboard exposes six tabs and the shared bracket scripts", () => {
  const html = readFileSync(new URL("../admin.html", import.meta.url), "utf8");
  assert.equal((html.match(/data-admin-tab="/g) || []).length, 6);
  for (const tab of ["overview", "teams", "bracket", "matches", "settings", "archive"]) {
    assert.match(html, new RegExp(`data-admin-tab="${tab}"`));
    assert.match(html, new RegExp(`id="admin-panel-${tab}"`));
  }
  assert.match(html, /js\/bracket\.js/);
  assert.match(html, /js\/admin-tabs\.js/);
  assert.match(html, /js\/admin-archive\.js/);
  assert.match(html, /css\/admin\.css/);
});

test("header switches to the mobile menu before navigation labels wrap", () => {
  const css = readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert.match(css, /\.main-nav a\{white-space:nowrap/);
  assert.match(css, /@media\(max-width:880px\)\{[\s\S]*?\.menu-toggle\{display:flex/);
  assert.match(css, /@media\(max-width:880px\)\{[\s\S]*?\.main-nav\{display:none/);
});

test("public tournament page and build include the 2.1 assets", () => {
  const tournamentPage = readFileSync(new URL("../tournament.html", import.meta.url), "utf8");
  const buildScript = readFileSync(new URL("../scripts/build-cloudflare.mjs", import.meta.url), "utf8");
  const packageJson = readFileSync(new URL("../package.json", import.meta.url), "utf8");
  assert.match(tournamentPage, /css\/bracket\.css/);
  assert.match(tournamentPage, /js\/bracket\.js/);
  assert.match(buildScript, /how-it-works\.html/);
  assert.match(packageJson, /js\/bracket\.js/);
  assert.match(packageJson, /js\/admin-tabs\.js/);
});
