import { getClassicStudy } from "../house/classic-studies.js";
import { GRAND_SALON } from "../house/salon-catalog.js";
import { createSalonTableLifecycle } from "../house/salon-table-lifecycle.js";

const online = (player, now) => now - player.seen < 12_000;
const playable = (id) => GRAND_SALON.hasGame(id) && GRAND_SALON.game(id).kind !== "runner";
const indexIn = (index, values) => Number.isInteger(index) && index >= 0 && index < values.length;
const fail = (status, error) => ({ status, error });

function validMove(action, board) {
  const game = GRAND_SALON.game(board.gameId);
  if (board.pattern) {
    switch (action?.type) {
      case "pattern-select": return indexIn(action.pieceIndex, board.pattern.tray);
      case "pattern-place": return indexIn(action.cellIndex, board.pattern.board);
      case "pattern-undo":
      case "pattern-reset": return true;
      default: return false;
    }
  }
  if (game.kind === "stack") {
    return action?.type === "reset-stack" || (action?.type === "peg" && indexIn(action.pegIndex, board.pegs));
  }
  if (action?.type === "memory") return game.kind === "memory" && typeof action.covered === "boolean";
  if (action?.type !== "answer") return false;
  const choices = game.kind === "classic"
    ? getClassicStudy(game.classicStudyId).chapters[board.chapter].options
    : game.chapters[board.chapter].choices;
  return indexIn(action.choiceIndex, choices);
}

export function createRoom(code, createdAt = Date.now()) {
  let players = [];
  let host;
  let game;
  let phase = "lobby";
  let lobbyId = 0;
  let round = 0;
  let winner = null;
  let opensAt = 0;

  function expired(now = Date.now()) {
    return now - createdAt >= 15 * 60_000 || (game !== undefined && players.every((p) => now - p.seen >= 60_000));
  }

  function lobby() {
    lobbyId++;
    phase = "lobby";
    winner = null;
    for (const player of players) {
      player.ready = player === host;
      player.seq = 0;
      player.table.clear();
    }
  }

  function syncPlayers({ op, token }, now) {
    players = players.filter((p) => now - p.seen < 60_000);
    const me = players.find((p) => p.token === token);
    if (me) {
      if (op === "leave") players = players.filter((p) => p !== me);
      else me.seen = now;
    }
    if (players.length && !players.includes(host)) {
      host = players.find((p) => online(p, now)) ?? players[0];
      host.ready = true;
    }
    if (phase === "playing" && players.length === 1) lobby();
    return me;
  }

  function snapshot(me, now, message) {
    const readyIn = phase === "playing" ? Math.max(0, opensAt - now) : 0;
    return {
      code, token: me.token, me: me.id, host: host.id, game, phase, lobbyId, round, winner, seq: me.seq,
      ...(me.winnerName && { winnerName: me.winnerName }),
      players: players.map((p) => ({
        id: p.id, name: p.name, ready: p.ready, part: (p.table.view().active?.chapter ?? 0) + 1, online: online(p, now),
      })),
      board: readyIn ? null : me.table.view().active,
      ...(readyIn && { readyIn }),
      ...(message && { message }),
    };
  }

  function dispatch(payload, now = Date.now()) {
    if (expired(now)) return fail(410, "This room has closed.");
    if (typeof payload?.op !== "string") return fail(400, "Choose a room action.");
    const { op } = payload;
    if (op !== "create" && (!game || payload.code !== code)) return fail(410, "This room is unavailable.");
    const me = syncPlayers(payload, now);

    if (op === "create" || op === "join") {
      if (op === "create" && game) return fail(409, "This room already exists.");
      if (op === "create" && !playable(payload.game)) return fail(400, "Choose a room game.");
      if (phase !== "lobby") return fail(409, "Wait for the host to reopen the lobby.");
      if (players.length >= 6) return fail(409, "All six places are taken.");
      const name = typeof payload.name === "string" ? payload.name.normalize().trim().replace(/\s+/gu, " ") : "";
      if (!name || [...name].length > 20 || /[<>\p{Cc}\p{Cf}\p{Cs}]/u.test(name)) return fail(400, "Choose a name of 1 to 20 characters.");
      if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return fail(409, "That name is taken in this room.");
      const player = {
        id: crypto.randomUUID(), token: crypto.randomUUID(), name, seen: now, ready: op === "create", seq: 0,
        table: createSalonTableLifecycle({ initial: null, createRunId: () => crypto.randomUUID(), persist() {}, changed() {} }),
      };
      if (op === "create") {
        game = payload.game;
        host = player;
      }
      players.push(player);
      return snapshot(player, now);
    }

    if (!me) return fail(410, "Your place in this room has expired.");
    if (op === "poll") return snapshot(me, now);
    if (op === "leave") return { left: true };
    if (op === "move") {
      if (phase !== "playing" || now < opensAt || payload.round !== round || payload.seq !== me.seq) return fail(409, "The board changed. Check the current position.");
      if (!validMove(payload.action, me.table.view().active)) return fail(400, "Choose a move on this board.");
      const effect = me.table.interact(payload.action);
      me.seq++;
      if (effect.kind === "chapter-complete") {
        if (effect.completedChapter + 1 === 3) {
          phase = "finished";
          winner = me.id;
          // The host can reopen the lobby before another participant polls.
          for (const player of players) player.winnerName = me.name;
        } else {
          me.table.finishChapter(effect.completedChapter);
        }
      }
      return snapshot(me, now, effect.message);
    }
    if (op === "ready") {
      if (phase !== "lobby" || me === host) return fail(409, "Only guests in the lobby can change readiness.");
      if (payload.lobbyId !== lobbyId) return fail(409, "The game changed. Check the new choice before you’re ready.");
      if (typeof payload.ready !== "boolean") return fail(400, "Choose whether you are ready.");
      me.ready = payload.ready;
      return snapshot(me, now);
    }
    if (me !== host) return fail(403, "Only the host can do that.");
    if (op === "set-game") {
      if (phase !== "lobby") return fail(409, "Change games in the lobby.");
      if (!playable(payload.game)) return fail(400, "Choose a room game.");
      game = payload.game;
      lobby();
    } else if (op === "start") {
      if (phase !== "lobby") return fail(409, "Start from the lobby.");
      if (players.length < 2 || !players.every((p) => p.ready && online(p, now))) return fail(409, "Wait for everyone to join and be ready.");
      round++;
      phase = "playing";
      // Allow a lobby poll to reach every guest before revealing any player's board.
      opensAt = now + 2200;
      for (const player of players) {
        player.winnerName = null;
        player.table.open(game);
      }
    } else if (op === "rematch") {
      if (phase !== "finished") return fail(409, "Finish this game first.");
      lobby();
    } else {
      return fail(400, "Unknown room action.");
    }
    return snapshot(me, now);
  }

  return { dispatch, expired };
}
