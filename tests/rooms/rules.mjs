import assert from "node:assert/strict";
import test from "node:test";
import { PATTERN_PUZZLES } from "../../dist/house/pattern-court.js";
import { createRoom } from "../../dist/rooms/engine.mjs";

const code = "ABCDEF";
const answer = (choiceIndex) => ({ type: "answer", choiceIndex });

function lobby(game = "mirror-forge") {
  const room = createRoom(code, 0);
  let time = 0;
  function send(op, seat, fields = {}, now = time) {
    const result = room.dispatch({ code, op, token: seat?.token, round: seat?.round, lobbyId: seat?.lobbyId, seq: seat?.seq, ...fields }, now);
    time = now + (op === "start" ? result.readyIn ?? 0 : 0);
    return result;
  }
  const host = send("create", null, { name: "Jas", game });
  const guest = send("join", null, { name: "Kiran" });
  return { room, send, host, guest };
}

test("only the host can start, with two to six ready players and a supported game", () => {
  const room = createRoom(code, 0);
  assert.equal(room.dispatch({ op: "create", name: "Jas", game: "sector-sprint" }, 0).status, 400);
  const { send, host, guest } = lobby();
  assert.equal(host.me, host.host);
  assert.equal(host.players[0].ready, true);
  assert.equal(guest.players[1].ready, false);
  assert.equal(guest.board, null);
  assert.equal(send("join", null, { name: " jas " }).status, 409);
  assert.equal(send("join", null, { name: "<>" }).status, 400);
  assert.equal(send("poll", { token: host.me }).status, 410);
  assert.equal(send("poll", host, { code: "OTHER" }).status, 410);
  assert.equal(send("start", guest).status, 403);
  assert.equal(send("set-game", guest, { game: "pallanguzhi" }).status, 403);
  assert.equal(send("set-game", host, { game: "unknown" }).status, 400);
  assert.equal(send("ready", guest, { ready: "yes" }).status, 400);
  assert.equal(send("start", host).status, 409);
  send("ready", guest, { ready: true });
  const changed = send("set-game", host, { game: "navakankari" });
  assert.equal(changed.game, "navakankari");
  assert.equal(changed.players[1].ready, false);
  for (const name of ["A", "B", "C", "D"]) {
    const seat = send("join", null, { name });
    send("ready", seat, { ready: true });
  }
  assert.equal(send("join", null, { name: "E" }).status, 409);
  assert.equal(send("ready", guest, { ready: true }).status, 409);
  assert.equal(send("start", host).status, 409);
  send("ready", send("poll", guest), { ready: true });
  const started = send("start", host);
  assert.equal(started.players.length, 6);
  assert.equal(started.phase, "playing");
  assert.equal(send("join", null, { name: "E" }).status, 409);
  assert.equal(send("set-game", host, { game: "mirror-forge" }).status, 409);
  assert.equal(send("rematch", host).status, 409);
});

test("only current moves change a private board, and the first to finish wins exactly once", () => {
  const { send, host, guest } = lobby();
  send("ready", guest, { ready: true });
  const starting = send("start", host);
  assert.equal(starting.board, null);
  assert.equal(starting.readyIn, 2200);
  assert.equal(send("poll", guest, {}, 1300).readyIn, 900);
  assert.equal(send("move", starting, { action: answer(1) }, 2199).status, 409);
  const first = send("poll", host, {}, 2200);
  assert.equal(first.seq, 0);
  assert.equal(first.round, 1);
  const other = send("poll", guest);
  assert.notEqual(first.token, other.token);
  assert.ok(!JSON.stringify(other).includes(first.token));
  assert.ok(!JSON.stringify(other).includes(first.board.runId));
  assert.deepEqual(Object.keys(other.players[0]).sort(), ["id", "name", "online", "part", "ready"]);
  first.board.chapter = 2;
  assert.equal(send("poll", host).board.chapter, 0);
  assert.equal(send("move", first, { action: answer(1), seq: 1 }).status, 409);
  for (const action of [null, answer(-1), answer(4), answer(1.5), answer("1"), { type: "peg", pegIndex: 0 }]) {
    assert.equal(send("move", first, { action }).status, 400);
  }
  const wrong = send("move", first, { action: answer(0), winner: host.me, board: first.board });
  assert.equal(wrong.board.chapter, 0);
  assert.equal(wrong.winner, null);
  assert.equal(wrong.seq, 1);
  const second = send("move", wrong, { action: answer(1) });
  assert.equal(send("move", wrong, { action: answer(1) }).status, 409);
  const guestView = send("poll", guest);
  assert.deepEqual(guestView.players.map((p) => p.part), [2, 1]);
  assert.equal(guestView.seq, 0);
  assert.equal(guestView.board.chapter, 0);
  const third = send("move", second, { action: answer(0) });
  assert.equal(third.phase, "playing");
  const won = send("move", third, { action: answer(0) });
  assert.equal(won.phase, "finished");
  assert.equal(won.winner, host.me);
  assert.equal(send("move", other, { action: answer(1) }).status, 409);
  assert.equal(send("rematch", guest).status, 403);
  const reset = send("rematch", host);
  assert.equal(reset.phase, "lobby");
  assert.equal(reset.board, null);
  assert.equal(reset.winner, null);
  const returned = send("poll", guest);
  assert.equal(returned.winnerName, "Jas");
  const newcomer = send("join", null, { name: "New" });
  assert.equal(newcomer.winnerName, undefined);
  send("leave", newcomer);
  assert.equal(send("start", host).status, 409);
  assert.equal(send("ready", guest, { ready: true }).status, 409);
  send("ready", returned, { ready: true });
  assert.equal(send("start", host).round, 2);
  assert.equal(send("poll", guest).winnerName, undefined);
  assert.equal(send("move", first, { action: answer(1) }).status, 409);
});

for (const game of ["navakankari", "aadu-puli-attam", "pallanguzhi", "lantern-ledger", "stack-architect", "pattern-court"]) {
  test(`${game} requires all three authored parts and uses its own action bounds`, () => {
    const { send, host, guest } = lobby(game);
    send("ready", guest, { ready: true });
    send("start", host);
    let state = send("poll", guest);
    function move(action) {
      state = send("move", state, { action });
      assert.ok(!state.error, state.error);
    }
    function reject(action) {
      assert.equal(send("move", state, { action }).status, 400);
    }
    function tower(n, from, to, spare) {
      if (!n) return;
      tower(n - 1, from, spare, to);
      move({ type: "peg", pegIndex: from });
      move({ type: "peg", pegIndex: to });
      tower(n - 1, spare, to, from);
    }
    for (let chapter = 0; chapter < 3; chapter++) {
      assert.equal(state.phase, "playing");
      assert.equal(state.board.chapter, chapter);
      if (game === "pattern-court") {
        reject({ type: "pattern-assist" });
        reject({ type: "pattern-select", pieceIndex: state.board.pattern.tray.length });
        reject({ type: "pattern-place", cellIndex: 9 });
        reject(answer(0));
        const puzzle = PATTERN_PUZZLES[chapter];
        for (const [cellIndex, mark] of puzzle.target.entries()) {
          if (puzzle.fixed.includes(cellIndex)) continue;
          move({ type: "pattern-select", pieceIndex: state.board.pattern.tray.indexOf(mark) });
          move({ type: "pattern-place", cellIndex });
        }
      } else if (game === "stack-architect") {
        reject({ type: "peg", pegIndex: 3 });
        tower(chapter + 2, 0, 2, 1);
      } else if (game === "lantern-ledger") {
        reject({ type: "memory", covered: 1 });
        move(answer([0, 1, 0][chapter]));
        assert.equal(state.board.chapter, chapter);
        move({ type: "memory", covered: true });
        move(answer([0, 1, 0][chapter]));
      } else {
        reject(answer(game === "pallanguzhi" && chapter < 2 ? 2 : 3));
        move(answer(chapter));
      }
    }
    assert.equal(state.phase, "finished");
    assert.equal(send("poll", host).winner, guest.me);
  });
}

test("the result reaches the other participant even if the winner leaves before the next poll", () => {
  const { send, host, guest } = lobby();
  send("ready", guest, { ready: true });
  send("start", host);
  let seat = send("poll", guest);
  for (const choice of [1, 0, 0]) seat = send("move", seat, { action: answer(choice) });
  send("leave", guest);
  const finished = send("poll", host);
  assert.equal(finished.phase, "finished");
  assert.equal(finished.winnerName, "Kiran");
});

test("disconnects preserve moves briefly, then transfer the host and reopen a lone player's lobby", () => {
  const { room, send, host, guest } = lobby();
  send("ready", guest, { ready: true });
  assert.equal(send("start", host, {}, 12_000).status, 409);
  send("poll", guest, {}, 12_000);
  send("start", host, {}, 12_000);
  const playing = send("poll", guest, {}, 14_200);
  send("move", playing, { action: answer(1) }, 14_200);
  assert.equal(send("poll", host, {}, 26_200).players[1].online, false);
  assert.equal(send("poll", guest, {}, 71_999).board.chapter, 1);
  const alone = send("poll", guest, {}, 86_200);
  assert.equal(alone.host, guest.me);
  assert.equal(alone.phase, "lobby");
  assert.equal(alone.winner, null);
  assert.equal(alone.players.length, 1);
  assert.equal(send("poll", host, {}, 86_200).status, 410);
  assert.equal(send("start", guest, {}, 86_200).status, 409);
  const next = send("join", null, { name: "Jas" }, 86_200);
  assert.deepEqual(send("leave", guest, {}, 86_200), { left: true });
  assert.equal(send("poll", next, {}, 86_200).host, next.me);
  send("leave", next, {}, 86_200);
  assert.equal(room.expired(86_200), true);
});

test("handoff prefers an online player and preserves the round until the last opponent leaves", () => {
  const { send, host, guest } = lobby();
  const third = send("join", null, { name: "Aman" });
  send("ready", guest, { ready: true });
  send("ready", third, { ready: true });
  send("start", host);
  send("poll", guest, {}, 10_000);
  const playing = send("poll", third, {}, 15_000);
  send("move", playing, { action: answer(1) }, 15_000);
  const next = send("poll", third, {}, 60_000);
  assert.equal(next.host, third.me);
  assert.equal(next.phase, "playing");
  assert.equal(next.board.chapter, 1);
  send("leave", guest, {}, 60_000);
  assert.equal(send("poll", third, {}, 60_000).phase, "lobby");
});

test("an idle room closes after a minute, and polling cannot extend the fifteen-minute limit", () => {
  assert.equal(lobby().room.expired(60_000), true);
  const { room, send, host } = lobby();
  for (let now = 50_000; now < 900_000; now += 50_000) {
    assert.equal(send("poll", host, {}, now).players.length, now < 60_000 ? 2 : 1);
  }
  assert.equal(room.expired(899_999), false);
  assert.equal(room.expired(900_000), true);
  assert.equal(send("poll", host, {}, 900_000).status, 410);
});
