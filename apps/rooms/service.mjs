import { createRoom } from "./engine.mjs";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const maxBytes = 4096;
export const busy = { status: 429, error: "The room host is busy. Try again shortly." };
export const protections = {
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Cache-Control": "no-store",
};

export function json(data) {
  return Response.json(data, { status: data.error ? data.status : 200, headers: protections });
}

export function availability(method, address) {
  return method === "GET" || method === "HEAD"
    ? json({ enabled: true, address })
    : json({ status: 405, error: "Use GET." });
}

export function roomStore(capacity) {
  const rooms = new Map();
  let sweep;

  function collect() {
    for (const [code, room] of rooms) {
      if (room.expired()) rooms.delete(code);
    }
    if (!rooms.size && sweep !== undefined) {
      clearInterval(sweep);
      sweep = undefined;
    }
  }

  return (code, payload) => {
    if (payload.op === "create") {
      collect();
      if (rooms.has(code)) return null;
      if (rooms.size >= capacity) return busy;
      const room = createRoom(code);
      const result = room.dispatch(payload);
      if (!result.error) {
        rooms.set(code, room);
        // An idle Durable Object may otherwise hibernate between polls and lose the table.
        sweep ??= setInterval(collect, 15_000);
      }
      return result;
    }
    const room = rooms.get(code);
    if (!room) return { status: 410, error: "This room has closed." };
    const result = room.dispatch(payload);
    if (room.expired()) collect();
    return result;
  };
}

// Keep only anonymous, short-lived counters per process or Worker isolate.
let windowEnds = 0;
let requests = 0;
let creates = 0;

export async function session(request, origin, dispatch) {
  const { method, headers, body } = request;
  if (method !== "POST") return json({ status: 405, error: "Use POST." });
  if ((headers.has("origin") && headers.get("origin") !== origin)
    || (headers.has("sec-fetch-site") && headers.get("sec-fetch-site") !== "same-origin")) {
    return json({ status: 403, error: "Open this room on its host." });
  }
  if (headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ status: 415, error: "Send a JSON room action." });
  }
  if (Date.now() >= windowEnds) {
    windowEnds = Date.now() + 10_000;
    requests = creates = 0;
  }
  if (++requests > 1200) return json(busy);

  const oversized = { status: 413, error: "Room action too large." };
  if (Number(headers.get("content-length")) > maxBytes) return json(oversized);
  let payload;
  try {
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    for await (const chunk of body ?? []) {
      if (size + chunk.byteLength > maxBytes) return json(oversized);
      bytes.set(chunk, size);
      size += chunk.byteLength;
    }
    payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)));
  } catch {
    return json({ status: 400, error: "Invalid JSON." });
  }
  if (typeof payload?.op !== "string") return json({ status: 400, error: "Choose a room action." });
  try {
    if (payload.op !== "create") {
      const { code } = payload;
      if (typeof code !== "string" || code.length !== 6 || ![...code].every((letter) => alphabet.includes(letter))) {
        return json({ status: 400, error: "Check the room code." });
      }
      return json(await dispatch(code, payload));
    }
    if ("code" in payload) return json({ status: 400, error: "The host chooses the room code." });
    if (++creates > 8) return json(busy);
    for (let attempt = 0; attempt < 4; attempt++) {
      const random = crypto.getRandomValues(new Uint8Array(6));
      const code = Array.from(random, (byte) => alphabet[byte % alphabet.length]).join("");
      const result = await dispatch(code, payload);
      if (result !== null) return json(result);
    }
  } catch {
    return json({ status: 503, error: "The room host is unavailable." });
  }
  return json(busy);
}
