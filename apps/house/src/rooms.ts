import { toDataURL } from "qrcode";
import { GAMES, GRAND_SALON, type GameId } from "./salon-catalog";
import { HOUSE_AUDIENCE_KEY, type ActiveGame } from "./house-state";
import { boardAction, escape, renderSalonBoard } from "./salon-board";
import { quickArt } from "./quick-art";

type Player = { id: string; name: string; ready: boolean; part: number; online: boolean };
type Ticket = { code: string; token: string };
type Room = Ticket & {
  me: string; host: string; game: GameId; lobbyId: number; round: number; seq: number;
  phase: "lobby" | "playing" | "finished"; players: Player[];
  board: ActiveGame | null; readyIn?: number; message?: string; winnerName?: string;
};
const ticketKey = "nindova:room:v1";
const codePattern = /^[A-HJ-NP-Z2-9]{6}$/;
const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const welcome = get("#roomWelcome");
const view = get("#roomView");
const entry = get<HTMLFormElement>("#roomEntry");
const gate = get<HTMLDialogElement>("#roomGate");
const status = get("#roomStatus");
const playerName = get<HTMLInputElement>("#playerName");
const roomCode = get<HTMLInputElement>("#roomCode");
const leave = get<HTMLButtonElement>("[data-leave]");
const solo = get("[data-solo]");
let inviteBase = location.origin + location.pathname;
let current: Room | null = null;
let ticket: Ticket | null = null;
let timer = 0;
let busy = false;
let requestId = 0;
let reconnecting = false;

function remember(value: Ticket | null) {
  ticket = value;
  try {
    if (value) sessionStorage.setItem(ticketKey, JSON.stringify(value));
    else sessionStorage.removeItem(ticketKey);
  } catch { /* A room can also be played without reload recovery. */ }
}

function showEntry(note = "") {
  clearTimeout(timer);
  current = null;
  remember(null);
  view.replaceChildren();
  view.hidden = leave.hidden = true;
  solo.hidden = entry.hidden = false;
  entry.removeAttribute("data-invited");
  view.before(welcome);
  roomCode.value = "";
  history.replaceState(null, "", location.pathname);
  status.textContent = note;
  playerName.focus();
}

function lineup(room: Room) {
  return room.players.map((p) => {
    const state = !p.online ? "Reconnecting" : room.phase === "playing" ? `Puzzle ${p.part}` :
      p.id === room.host ? "Host" : p.ready ? "Ready" : "Waiting";
    return `<li><i aria-hidden="true"></i><strong>${escape(p.name)}${p.id === room.me ? " (you)" : ""}</strong>
      <span class="${p.online && p.ready ? "present" : ""}">${state}</span></li>`;
  }).join("");
}

function lobby(room: Room) {
  const host = room.me === room.host;
  const game = GRAND_SALON.game(room.game);
  const link = inviteBase + "#" + room.code;
  return `<div class="room-lobby">
    <div class="room-panel waiting">
      <div class="invite-line">
        <div><p class="kicker">Room code</p><strong data-code>${room.code}</strong>
        <a href="${escape(link)}" data-invite>Copy invite link</a></div>
        <img width="128" height="128" data-qr alt="Scan to join this room">
      </div>
      <p class="room-note">Friends can scan this code or enter it under Multiplayer on the same site.</p>
      ${room.winnerName ? `<p class="last-winner" role="status">${escape(room.winnerName)} won the last round.</p>` : ""}
      <h2>Players <span data-count></span></h2>
      <ul class="seat-list" data-players aria-live="polite"></ul>
      <button type="button" class="primary-action" ${host ? "data-start" : "data-ready"}></button>
      <p class="room-note" data-hint></p>
    </div>
    <div class="room-options">
      <p class="kicker">${host ? "You’re hosting" : "The host chose"}</p>
      <h1 tabindex="-1">${host ? "Choose a game" : escape(game.title)}</h1>
      <p>Everyone gets the same three puzzles. First to solve all three wins.</p>
      ${host ? `<div class="room-games">${GAMES.filter(g => g.kind !== "runner").map(g => `
        <button type="button" data-select-game="${g.id}" aria-pressed="${g.id === room.game}">
          ${quickArt(g.id)}<span>${escape(g.title)}</span>
        </button>`).join("")}</div>` : `<div class="room-poster">${quickArt(room.game)}</div>`}
      <p class="game-summary"><b>${escape(game.title)}</b> · ${escape(game.goal)}</p>
    </div>
  </div>`;
}

function playing(room: Room) {
  const game = GRAND_SALON.game(room.game);
  return `<div class="room-round">
    <div class="room-title-line"><h1 tabindex="-1">${escape(game.title)}</h1><span data-part></span></div>
    <ul class="seat-list" data-players></ul>
    <aside class="table-guide">
      <div><span>Goal</span><strong>${escape(game.goal)}</strong></div>
      <details><summary>How to play</summary>
        <ol>${game.howToPlay.map(step => `<li>${escape(step.replace("Undo, Reset, or Place one for me", "Undo or Reset"))}</li>`).join("")}</ol>
      </details>
    </aside>
    <div class="game-chamber game-chamber-${game.id}"><p role="status">Getting everyone’s boards ready…</p></div>
  </div>`;
}

function finish(room: Room) {
  const winner = room.winnerName;
  return `<div class="room-panel room-result"><div class="room-poster">${quickArt(room.game)}</div>
    <p class="kicker">${escape(GRAND_SALON.game(room.game).title)} · Round complete</p>
    <h1 tabindex="-1" data-winner>${winner ? escape(winner) + " wins!" : "Round complete"}</h1>
    <p>All three puzzles solved.</p>
    ${room.me === room.host ? '<button type="button" class="primary-action" data-rematch>Play another game →</button>'
      : '<p class="room-note">Your host can choose another game.</p>'}
    <button type="button" class="text-action" data-finish-leave>Leave room</button>
  </div>`;
}

function render(room: Room) {
  const previous = current;
  const newScreen = previous?.phase !== room.phase || previous.host !== room.host || previous.round !== room.round;
  const changedGame = previous?.game !== room.game;
  current = room;
  welcome.remove();
  view.hidden = leave.hidden = false;
  solo.hidden = true;
  if (newScreen || changedGame) {
    view.dataset.phase = room.phase;
    view.dataset.game = room.game;
    view.innerHTML = room.phase === "lobby" ? lobby(room) : room.phase === "playing" ? playing(room) : finish(room);
    if (newScreen) {
      window.scrollTo(0, 0);
      get("#roomView h1").focus({ preventScroll: true });
    } else {
      view.querySelector<HTMLElement>('[data-select-game][aria-pressed="true"]')?.focus({ preventScroll: true });
    }
    if (room.phase === "lobby") {
      const qr = get<HTMLImageElement>("[data-qr]");
      toDataURL(inviteBase + "#" + room.code, { width: 320, margin: 4 })
        .then(url => { qr.src = url; }).catch(() => { qr.hidden = true; });
    }
  }
  if (room.phase === "finished") return;
  if (newScreen || changedGame || JSON.stringify(room.players) !== JSON.stringify(previous?.players)) {
    get("[data-players]").innerHTML = lineup(room);
    if (room.phase === "lobby") {
      get("[data-count]").textContent = room.players.length + " / 6";
      const canStart = room.players.length > 1 && room.players.every(p => p.ready && p.online);
      const me = room.players.find(p => p.id === room.me)!;
      if (room.host === room.me) {
        const start = get<HTMLButtonElement>("[data-start]");
        start.textContent = "Start " + GRAND_SALON.game(room.game).title + " →";
        start.disabled = !canStart;
        get("[data-hint]").textContent = canStart ? "Everyone’s ready." :
          room.players.length === 1 ? "Invite a friend to get started." : "Waiting for everyone to be ready.";
      } else {
        const ready = get<HTMLButtonElement>("[data-ready]");
        ready.ariaPressed = String(me.ready);
        ready.textContent = me.ready ? "Ready ✓ · Undo" : "I’m ready";
        get("[data-hint]").textContent = me.ready ? "Waiting for the host to start." : "Ready up to play " + GRAND_SALON.game(room.game).title + ".";
      }
    }
  }
  if (room.phase !== "playing" || !room.board || (!newScreen && previous?.board && room.seq === previous.seq)) return;
  const board = room.board;
  const part = get("[data-part]");
  part.dataset.part = String(board.chapter + 1);
  part.textContent = `Puzzle ${board.chapter + 1} of 3`;
  const chamber = get(".game-chamber");
  const focused = Array.from(chamber.querySelectorAll("button")).indexOf(document.activeElement as HTMLButtonElement);
  chamber.innerHTML = renderSalonBoard(board, null, true);
  if (previous?.board?.chapter !== board.chapter) {
    window.scrollTo(0, 0);
    get("#roomView h1").focus({ preventScroll: true });
  } else if (focused >= 0) {
    const buttons = chamber.querySelectorAll("button");
    const next = board.memoryCovered ? chamber.querySelector('[data-answer="0"]') :
      buttons[focused]?.disabled ? chamber.querySelector("button:enabled") : buttons[focused];
    if (next instanceof HTMLElement) next.focus({ preventScroll: true });
  }
}

async function request(op: string, fields: Record<string, unknown> = {}) {
  if (busy) return;
  clearTimeout(timer);
  const id = ++requestId;
  busy = op !== "poll";
  let refresh = false;
  try {
    const response = await fetch("./session", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...ticket, op, ...fields }), signal: AbortSignal.timeout(8000), cache: "no-store",
    });
    const result = await response.json();
    if (id !== requestId) return;
    if (!response.ok) {
      refresh = response.status === 409;
      if (response.status === 410 && ticket) showEntry(result.error);
      else status.textContent = result.error || "Try again.";
      return;
    }
    if (result.left) return showEntry();
    if (!ticket) remember({ code: result.code, token: result.token });
    if (op !== "poll" || reconnecting || current?.phase !== result.phase) status.textContent = result.message || "";
    reconnecting = false;
    render(result);
  } catch {
    if (id !== requestId) return;
    reconnecting = true;
    status.textContent = ticket ? "Connection lost. Reconnecting…" : "Can’t reach the room host. Check your connection and try again.";
    if (op === "leave") showEntry("Left this device. Your place will clear when the host times out.");
  } finally {
    if (id === requestId) {
      busy = false;
      if (ticket) {
        const interval = current?.phase === "playing" ? current.readyIn ?? 1100 : 1700;
        timer = window.setTimeout(() => request("poll"), refresh ? 0 : interval);
      }
    }
  }
}

function enter(join: boolean) {
  const name = playerName.value.trim();
  const code = roomCode.value.trim().toUpperCase();
  if (!name) {
    status.textContent = "Choose a nickname first.";
    return playerName.focus();
  }
  if (join && !codePattern.test(code)) {
    status.textContent = "Enter a six-character room code.";
    return roomCode.focus();
  }
  void (join ? request("join", { name, code }) : request("create", { name, game: "mirror-forge" }));
}

entry.addEventListener("submit", event => { event.preventDefault(); enter(true); });
get("[data-create]").onclick = () => enter(false);
leave.onclick = () => request("leave");
view.addEventListener("click", async event => {
  if (!current || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("[data-invite]");
  if (link) {
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = "Invite link copied.";
    } catch {
      link.textContent = link.href;
      const selection = window.getSelection();
      selection?.selectAllChildren(link);
      status.textContent = "Copy the selected link or share your code.";
    }
    return;
  }
  const btn = event.target.closest<HTMLButtonElement>("button:enabled");
  if (!btn) return;
  const data = btn.dataset;
  if (data.selectGame) {
    if (data.selectGame !== current.game) await request("set-game", { game: data.selectGame });
  } else if (data.ready !== undefined) {
    await request("ready", { lobbyId: current.lobbyId, ready: !current.players.find(p => p.id === current?.me)?.ready });
  } else if (data.start !== undefined) await request("start");
  else if (data.rematch !== undefined) await request("rematch");
  else if (data.finishLeave !== undefined) await request("leave");
  else {
    const action = boardAction(btn);
    if (action) await request("move", { round: current.round, seq: current.seq, action });
  }
});

async function init() {
  const code = location.hash.slice(1).toUpperCase();
  try {
    const response = await fetch("./availability.json", { cache: "no-store" });
    const config = await response.json();
    get("#roomChecking").hidden = true;
    if (!config.enabled) {
      get("#roomGuide").hidden = false;
      return;
    }
    if (config.address) inviteBase = config.address;
  } catch {
    get("#roomChecking").textContent = "The room host is offline. Check your network and reload, or return to Quick play.";
    return;
  }
  let admitted = false;
  try {
    admitted = localStorage.getItem(HOUSE_AUDIENCE_KEY) === "acknowledged";
    const saved = JSON.parse(sessionStorage.getItem(ticketKey) || "null");
    if (typeof saved?.code === "string" && codePattern.test(saved.code) && (!code || code === saved.code)
      && typeof saved.token === "string" && /^[0-9a-f-]{36}$/.test(saved.token)) {
      ticket = { code: saved.code, token: saved.token };
    }
  } catch { /* Storage is optional. */ }
  if (!admitted) {
    gate.addEventListener("cancel", event => event.preventDefault());
    gate.showModal();
    await new Promise<void>(resolve => gate.addEventListener("close", () => resolve(), { once: true }));
    try { localStorage.setItem(HOUSE_AUDIENCE_KEY, "acknowledged"); } catch { /* Ask again next time. */ }
  }
  if (ticket) {
    leave.hidden = false;
    return request("poll");
  }
  entry.hidden = false;
  if (codePattern.test(code)) {
    roomCode.value = code;
    entry.setAttribute("data-invited", "");
  }
  playerName.focus({ preventScroll: true });
}

void init();
