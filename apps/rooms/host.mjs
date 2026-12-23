import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { dirname, extname, join } from "node:path";
import { availability, json, protections, roomStore, session } from "./service.mjs";

const lan = process.argv.includes("--lan");
const tunnel = process.argv.includes("--public");
const port = Number(process.env.PORT ?? 4173);
if (lan && tunnel) throw new Error("Choose --lan or --public.");
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Invalid PORT.");

const root = dirname(import.meta.dirname);
const types = new Map(Object.entries({
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
  ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
  ".pagefind": "application/octet-stream", ".pf_fragment": "application/octet-stream",
  ".pf_index": "application/octet-stream", ".pf_meta": "application/octet-stream",
}));
const folders = new Set(["_astro", "brand", "docs", "house", "licenses", "media", "pagefind", "play", "rooms"]);
const rootFiles = /^(index\.html|404\.html|nindova\.html|favicon\.svg|play-qr\.svg|sitemap-[\w-]+\.xml)$/;
const assets = new Map();

// Snapshot the small public build once. No request path ever reaches the filesystem.
function loadAssets(path) {
  for (const entry of readdirSync(join(root, path), { withFileTypes: true })) {
    if (!/^[\w-][\w.-]*$/.test(entry.name)) continue;
    const file = path + "/" + entry.name;
    if (path === "/rooms" && entry.name !== "index.html") continue;
    if (entry.isDirectory() && (path || folders.has(entry.name))) loadAssets(file);
    if (!entry.isFile() || !types.has(extname(file))) continue;
    if (!path && !rootFiles.test(entry.name)) continue;
    assets.set(file, readFileSync(join(root, file)));
  }
}

loadAssets("");
if (!assets.has("/index.html") || !assets.has("/rooms/index.html")) throw new Error("Build Nindova before hosting rooms.");
const dispatch = roomStore(128);
const addresses = lan ? Object.values(networkInterfaces()).flat()
  .filter((item) => item.family === "IPv4" && !item.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(item.address))
  .map((item) => item.address) : [];
const localHosts = new Set();
let shareAddress;

async function send(response, result) {
  response.setHeaders(result.headers);
  response.writeHead(result.status).end(await result.text());
}

const server = createServer({ requestTimeout: 10_000, headersTimeout: 5000 }, async (request, response) => {
  const { method, headers, url } = request;
  const host = headers.host?.toLowerCase();
  const path = url.split("?", 1)[0];
  const local = localHosts.has(host) && (!lan || addresses.includes(request.socket.localAddress) || request.socket.localAddress === "127.0.0.1");
  if (!local && !(tunnel && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d{1,5})?$/.test(host))) {
    return send(response, json({ status: 403, error: "Invalid room host." }));
  }
  if (path === "/rooms/availability.json") {
    return send(response, availability(method, request.socket.localAddress === "127.0.0.1" ? shareAddress : undefined));
  }
  if (path === "/rooms/session") {
    const body = request.iterator({ destroyOnReturn: false });
    const origin = (local ? "http://" : "https://") + host;
    const result = await session({ method, headers: new Headers(headers), body }, origin, dispatch);
    request.resume();
    return send(response, result);
  }
  response.setHeaders(new Headers(protections));
  if (method !== "GET" && method !== "HEAD") return response.writeHead(405).end();
  if (assets.has(path + "/index.html")) {
    return response.writeHead(308, { Location: path + "/" + url.slice(path.length) }).end();
  }
  const file = path.endsWith("/") ? path + "index.html" : path;
  if (!assets.has(file)) return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": types.get(extname(file)) }).end(assets.get(file));
});

server.listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
  const suffix = server.address().port === 80 ? "" : ":" + server.address().port;
  for (const address of ["127.0.0.1", "localhost", ...addresses]) localHosts.add(address + suffix);
  console.log("Nindova rooms: http://127.0.0.1" + suffix + "/rooms/");
  for (const address of addresses) {
    const url = "http://" + address + suffix + "/rooms/";
    shareAddress ??= url;
    console.log("Nindova LAN: " + url);
  }
  if (lan && !shareAddress) console.warn("No private IPv4 address found. Connect to Wi-Fi and restart the host.");
});
