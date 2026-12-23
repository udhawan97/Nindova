import { DurableObject } from "cloudflare:workers";
import { availability, busy, json, roomStore, session } from "../../dist/rooms/service.mjs";

export class Room extends DurableObject {
  #dispatch = roomStore(1);
  #creates = 0;

  // One separate, anonymous counter limits creation across Worker isolates.
  admit() {
    if (this.#creates >= 8) return false;
    this.#creates++;
    setTimeout(() => this.#creates--, 60_000);
    return true;
  }

  turn(code, payload) {
    return this.#dispatch(code, payload);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (!local && url.protocol !== "https:") return json({ status: 403, error: "Use HTTPS." });
    if (url.pathname === "/rooms/availability.json") return availability(request.method);
    if (url.pathname === "/rooms/session") {
      return session(request, url.origin, async (code, payload) => {
        if (payload.op === "create" && !(await env.ROOMS.getByName("capacity").admit())) return busy;
        return env.ROOMS.getByName(code).turn(code, payload);
      });
    }
    return env.ASSETS.fetch(request);
  },
};
