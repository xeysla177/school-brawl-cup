(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const mapLabel = (map) => {
    if (typeof window !== "undefined" && window.SBC && typeof window.SBC.mapLabel === "function") {
      return window.SBC.mapLabel(map);
    }
    return String(map || "");
  };

  const teamIcon = (team, size = "sm") => {
    if (typeof window !== "undefined" && window.SBC && typeof window.SBC.teamIconHTML === "function") {
      return window.SBC.teamIconHTML(team, size);
    }
    return "";
  };

  const stateLabel = (status) => ({
    completed: "ЗАВЕРШЁН", bye: "ПРОХОД БЕЗ МАТЧА", live: "ИДЁТ МАТЧ", pending: "ОЖИДАЕТ"
  })[status] || "ОЖИДАЕТ";

  function roundTitle(round, total) {
    const fromEnd = total - round;
    if (fromEnd === 0) return "ФИНАЛ";
    if (fromEnd === 1) return "ПОЛУФИНАЛ";
    if (fromEnd === 2) return "ЧЕТВЕРТЬФИНАЛ";
    return `РАУНД ${round}`;
  }

  function matchTitle(match, finalRound) {
    if (match.round_number === finalRound && Number(match.match_number) === 2) return "МАТЧ ЗА 3-Е МЕСТО";
    if (match.round_number === finalRound) return "ФИНАЛ";
    return `МАТЧ ${match.match_number}`;
  }

  function buildRounds(matches) {
    const list = Array.isArray(matches) ? matches : [];
    const finalRound = list.reduce((max, match) => Math.max(max, Number(match.round_number) || 0), 0);
    const bronzeMatch = list.find(match =>
      match.round_number === finalRound && Number(match.match_number) === 2
    ) || null;
    const grouped = new Map();

    for (const match of list) {
      if (!match.round_number || match === bronzeMatch) continue;
      if (!grouped.has(match.round_number)) grouped.set(match.round_number, []);
      grouped.get(match.round_number).push(match);
    }

    const rounds = [...grouped.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([number, items]) => ({
        number,
        matches: items.sort((a, b) => Number(a.match_number) - Number(b.match_number))
      }));

    return { rounds, finalRound, bronzeMatch };
  }

  function rosterLine(team) {
    const roster = Array.isArray(team?.roster) ? team.roster : [];
    return roster.slice(0, 3).map(player => String(player.nick || "").trim()).filter(Boolean).join(" · ");
  }

  function teamRow(team, match, slot, winnerId) {
    const score = slot === 1 ? match.score1 : match.score2;
    const isWinner = Boolean(winnerId && winnerId === (slot === 1 ? match.team1_id : match.team2_id));
    const name = team?.team_name || (slot === 1 ? "Ожидает команду" : "Ожидает соперника");
    const seed = team?.team_number ? `#${escapeHTML(team.team_number)}` : slot === 1 ? "A" : "B";
    const roster = rosterLine(team);

    return `<div class="esports-team${isWinner ? " is-winner" : ""}${team ? "" : " is-empty"}">
      <span class="esports-seed">${seed}</span>
      ${team ? teamIcon(team, "xs") : ""}
      <span class="esports-team-name">${escapeHTML(name)}</span>
      <span class="esports-score">${score === null || score === undefined || score === "" ? "—" : escapeHTML(score)}</span>
      ${roster ? `<span class="esports-roster">${escapeHTML(roster)}</span>` : ""}
    </div>`;
  }

  function matchCard(match, teamsById, finalRound, bronzeMatch, options = {}) {
    const first = teamsById.get(match.team1_id);
    const second = teamsById.get(match.team2_id);
    const status = String(match.status || "pending");
    const badges = [
      match.mode ? `<span>${escapeHTML(match.mode)}</span>` : "",
      match.map ? `<span>${escapeHTML(mapLabel(match.map))}</span>` : "",
      match.score1 !== null && match.score2 !== null && match.score1 !== undefined && match.score2 !== undefined
        ? `<span class="esports-result-score">${escapeHTML(match.score1)} : ${escapeHTML(match.score2)}</span>` : ""
    ].filter(Boolean).join("");
    const attributes = [
      `data-match-id="${escapeHTML(match.id)}"`,
      match.next_match_id ? `data-next="${escapeHTML(match.next_match_id)}"` : "",
      match.next_match_id ? `data-next-slot="${Number(match.next_slot) || 1}"` : "",
      bronzeMatch && match.round_number === finalRound - 1 ? 'data-bronze-source="true"' : ""
    ].filter(Boolean).join(" ");
    const isBronze = Boolean(options.isBronze);
    const isFinal = match.round_number === finalRound && Number(match.match_number) === 1;

    return `<article class="esports-match status-${escapeHTML(status)}${isBronze ? " is-bronze" : ""}${isFinal ? " is-final" : ""}" ${attributes}>
      <div class="esports-match-head">
        <span class="esports-match-title">${matchTitle(match, finalRound)}</span>
        <span class="esports-state">${stateLabel(status)}</span>
      </div>
      <div class="esports-teams">${teamRow(first, match, 1, match.winner_team_id)}${teamRow(second, match, 2, match.winner_team_id)}</div>
      ${badges ? `<div class="esports-badges">${badges}</div>` : ""}
    </article>`;
  }

  function podiumHTML(data) {
    const placements = data?.placements;
    const teamsById = new Map((data?.teams || []).map(team => [team.id, team]));
    const card = (id, medal, label, modifier) => {
      const team = teamsById.get(id);
      if (!team) return "";
      return `<article class="podium-card ${modifier}">
        <span class="podium-medal">${medal}</span>
        <div class="podium-copy">
          <span class="podium-label">${label}</span>
          <b>${escapeHTML(team.team_name)}</b>
          <small>${escapeHTML(rosterLine(team) || "Состав команды")}</small>
        </div>
        ${teamIcon(team, "xl")}
      </article>`;
    };
    const cards = [
      card(placements?.first, "🥇", "ЧЕМПИОН", "podium-first"),
      card(placements?.second, "🥈", "2 МЕСТО", "podium-second"),
      ...(placements?.third || []).map(id => card(id, "🥉", "3 МЕСТО", "podium-third"))
    ].filter(Boolean).join("");

    return `<section class="bracket-podium${cards ? "" : " is-empty"}">
      <div class="podium-heading"><span>HALL OF CHAMPIONS</span><h3>ПОДИУМ ТУРНИРА</h3></div>
      ${cards ? `<div class="podium-cards">${cards}</div>` : '<p class="podium-empty-copy">Имена призёров появятся после завершения финальных матчей.</p>'}
    </section>`;
  }

  function bracketHTML(data, options = {}) {
    const { rounds, finalRound, bronzeMatch } = buildRounds(data?.matches);
    if (!rounds.length) {
      return '<div class="empty-state">Сетка появится после создания турнира.</div>';
    }

    const teamsById = new Map((data?.teams || []).map(team => [team.id, team]));
    const slotCount = Math.max(1, ...rounds.map(round => round.matches.length));
    const startRow = (count, total) => Math.floor((total - count) / 2) + 1;

    const columns = rounds.map(round => {
      const offset = startRow(round.matches.length, slotCount);
      const mainNodes = round.matches.map((match, index) => `<div class="bracket-node" data-match-id="${escapeHTML(match.id)}" style="--node-row:${offset + index}">
        ${matchCard(match, teamsById, finalRound, bronzeMatch)}
      </div>`).join("");
      const bronzeNode = round.number === finalRound && bronzeMatch
        ? `<div class="bracket-node is-bronze-node" data-match-id="${escapeHTML(bronzeMatch.id)}" style="--node-row:${offset + round.matches.length}">
            ${matchCard(bronzeMatch, teamsById, finalRound, bronzeMatch, { isBronze: true })}
          </div>`
        : "";
      return `<section class="bracket-column" data-round="${escapeHTML(round.number)}">
        <div class="bracket-column-head"><span>${roundTitle(round.number, rounds.length)}</span><small>${round.matches.length} ${round.matches.length === 1 ? "матч" : "матча"}</small></div>
        <div class="bracket-node-list" style="--node-count:${slotCount}">${mainNodes}${bronzeNode}</div>
      </section>`;
    }).join("");

    return `<section class="esports-bracket${options.admin ? " is-admin" : ""}">
      ${podiumHTML(data)}
      <div class="bracket-guide"><span>ПУТЬ К ФИНАЛУ</span><small>Линии показывают, откуда придёт победитель. Матч за 3-е место выделен фиолетовым.</small></div>
      <div class="bracket-scroll" tabindex="0" aria-label="Турнирная сетка, прокрутите горизонтально при необходимости">
        <div class="bracket-field">
          <svg class="bracket-links" aria-hidden="true"></svg>
          <div class="bracket-columns">${columns}</div>
        </div>
      </div>
    </section>`;
  }

  function svgPath(field, fromNode, toNode, kind, slot) {
    const fieldRect = field.getBoundingClientRect();
    const fromRect = fromNode.getBoundingClientRect();
    const toRect = toNode.getBoundingClientRect();
    if (!fromRect.width || !toRect.width) return null;

    const startX = fromRect.right - fieldRect.left + 2;
    const startY = fromRect.top + fromRect.height / 2 - fieldRect.top + (kind === "bronze" ? (slot === 2 ? 12 : -12) : 0);
    const endX = toRect.left - fieldRect.left - 2;
    const endY = toRect.top + toRect.height / 2 - fieldRect.top;
    const midX = startX + Math.max(18, (endX - startX) / 2);

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", `M ${startX} ${startY} H ${midX} V ${endY} H ${endX}`);
    path.setAttribute("class", `bracket-link ${kind === "bronze" ? "is-bronze" : ""}${slot === 2 ? " is-lower" : ""}`);
    return path;
  }

  function drawBracketLinks(root) {
    const fields = root?.classList?.contains("bracket-field")
      ? [root]
      : [...(root?.querySelectorAll?.(".bracket-field") || [])];
    if (!fields.length && typeof document !== "undefined") {
      fields.push(...document.querySelectorAll(".bracket-field"));
    }

    for (const field of fields) {
      const svg = field.querySelector(".bracket-links");
      if (!svg) continue;
      const width = field.scrollWidth;
      const height = field.scrollHeight;
      if (!width || !height) continue;

      svg.setAttribute("width", String(width));
      svg.setAttribute("height", String(height));
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      svg.replaceChildren();

      const nodesById = new Map([...field.querySelectorAll(".bracket-node")].map(node => [node.dataset.matchId, node]));
      const addLink = (match, toNode, kind) => {
        const fromNode = match.closest(".bracket-node");
        if (!fromNode || !toNode) return;
        const path = svgPath(field, fromNode, toNode, kind, Number(match.dataset.nextSlot) || 1);
        if (path) svg.appendChild(path);
      };

      for (const match of field.querySelectorAll(".esports-match[data-next]")) {
        addLink(match, nodesById.get(match.dataset.next), "winner");
      }
      const bronzeNode = field.querySelector(".bracket-node.is-bronze-node");
      if (bronzeNode) {
        for (const match of field.querySelectorAll('.esports-match[data-bronze-source="true"]')) {
          addLink(match, bronzeNode, "bronze");
        }
      }
    }
  }

  const fieldObservers = new WeakMap();

  function observeField(root, field) {
    if (typeof window === "undefined" || typeof ResizeObserver !== "function") return;
    const previous = fieldObservers.get(root);
    if (previous) previous.disconnect();

    const observer = new ResizeObserver(() => {
      if (field.isConnected) drawBracketLinks(field);
    });
    const target = field.querySelector(".bracket-columns") || field;
    observer.observe(target);
    fieldObservers.set(root, observer);
  }

  function attachBracket(root, data, options = {}) {
    if (!root) return;
    root.innerHTML = bracketHTML(data, options);
    const schedule = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (callback) => callback();
    schedule(() => schedule(() => drawBracketLinks(root)));
    root.querySelectorAll(".bracket-field").forEach(field => observeField(root, field));

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => drawBracketLinks(root));
    }
  }

  function redrawBrackets() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".bracket-field").forEach(field => drawBracketLinks(field));
  }

  if (typeof window !== "undefined") {
    window.SBC = window.SBC || {};
    Object.assign(window.SBC, { buildRounds, bracketHTML, attachBracket, drawBracketLinks, redrawBrackets });
    window.addEventListener("resize", redrawBrackets);
    document.addEventListener("toggle", event => {
      if (event.target?.matches?.("details")) redrawBrackets();
    }, true);
    if (document.fonts?.ready) document.fonts.ready.then(redrawBrackets);
  }

  const api = { buildRounds, bracketHTML, attachBracket, drawBracketLinks, redrawBrackets, roundTitle };
  if (typeof globalThis !== "undefined") globalThis.SBCBracket = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
