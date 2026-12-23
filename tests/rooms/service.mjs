import assert from "node:assert/strict";
import test from "node:test";
import { availability, roomStore, session } from "../../dist/rooms/service.mjs";

const origin = "https://rooms.example";
const endpoint = origin + "/rooms/session";
const create = { op: "create", game: "mirror-forge", name: "Jas" };

function post(dispatch, payload, headers = {}) {
  return session(new Request(endpoint, {
    method: "POST",
    headers: { origin, "content-type": "application/json; charset=utf-8", ...headers },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  }), origin, dispatch);
}

test("availability discloses a LAN address only when supplied by the host", async () => {
  const address = "http://192.168.1.4:4173/rooms/";
  assert.deepEqual(await availability("GET", address).json(), { enabled: true, address });
  const remote = availability("GET");
  assert.deepEqual(await remote.json(), { enabled: true });
  assert.equal(remote.headers.get("cache-control"), "no-store");
  assert.equal(availability("POST").status, 405);
});

test("rejects cross-origin requests, bad JSON and oversized bodies before dispatch", async (t) => {
  const dispatch = t.mock.fn();
  assert.equal((await session(new Request(endpoint), origin, dispatch)).status, 405);
  for (const [payload, headers, status] of [
    [create, { origin: origin + ".invalid" }, 403],
    [create, { origin: "null" }, 403],
    [create, { "sec-fetch-site": "cross-site" }, 403],
    [create, { "content-type": "text/plain" }, 415],
    ["{", {}, 400],
    [null, {}, 400],
    [{ ...create, code: "ABCDEF" }, {}, 400],
    [{ op: "join", code: "I0O1!?" }, {}, 400],
    [create, { "content-length": "4097" }, 413],
    [{ ...create, name: "é".repeat(2048) }, {}, 413],
  ]) {
    const response = await post(dispatch, payload, headers);
    assert.equal(response.status, status);
    assert.equal((await response.json()).status, status);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.has("access-control-allow-origin"), false);
  }
  assert.equal(dispatch.mock.callCount(), 0);
});

test("code collisions retry without replacing an existing room and eventually stop", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const rooms = roomStore(2);
  let original;
  const response = await post((code, payload) => {
    original ??= rooms(code, create);
    return rooms(code, payload);
  }, create);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const host = await response.json();
  assert.match(host.code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.notEqual(host.code, original.code);
  const poll = await post(rooms, { op: "poll", code: original.code, token: original.token });
  assert.deepEqual(await poll.json(), original);
  const collision = t.mock.fn(() => null);
  assert.equal((await post(collision, create)).status, 429);
  assert.equal(collision.mock.callCount(), 4);
});

test("unknown and closed rooms stay closed, leaving and inactivity free capacity", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: Date.now() });
  const rooms = roomStore(1);
  const join = (code) => post(rooms, { op: "join", name: "Kiran", code });
  assert.equal((await join("ABCDEF")).status, 410);
  const { code, token } = await (await post(rooms, create)).json();
  assert.equal((await post(rooms, create)).status, 429);
  assert.equal((await post(rooms, { op: "leave", code, token })).status, 200);
  assert.equal((await join(code)).status, 410);
  const next = await (await post(rooms, create)).json();
  assert.ok(next.token);
  t.mock.timers.tick(60_000);
  assert.equal((await join(next.code)).status, 410);
  assert.equal((await post(rooms, create)).status, 200);
});
