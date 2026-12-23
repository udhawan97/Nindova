import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "dist");
const siteOutput = resolve(root, "apps/site/dist");
const sessionOutput = resolve(root, "apps/session/dist");
const houseOutput = resolve(root, "apps/house/dist");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(siteOutput, output, { recursive: true });
await mkdir(resolve(output, "play"), { recursive: true });
await cp(resolve(sessionOutput, "index.html"), resolve(output, "play/index.html"));
await cp(resolve(sessionOutput, "assets"), resolve(output, "play/assets"), { recursive: true });
await cp(resolve(sessionOutput, "manifest.webmanifest"), resolve(output, "play/manifest.webmanifest"));
await cp(resolve(sessionOutput, "sw.js"), resolve(output, "play/sw.js"));
await cp(resolve(sessionOutput, "nindova.html"), resolve(output, "nindova.html"));
await mkdir(resolve(output, "house"), { recursive: true });
await cp(houseOutput, resolve(output, "house"), { recursive: true });

// The release ZIP can host a game night without installing dependencies.
for (const file of ["engine.mjs", "service.mjs", "host.mjs"]) {
  await cp(resolve(root, "apps/rooms", file), resolve(output, "rooms", file));
}
await writeFile(resolve(output, ".assetsignore"), "/rooms/*.mjs\n");
await writeFile(resolve(output, "_headers"), `/*
  Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: same-origin
`);
console.log("Composed dist/: landing, docs, /house/, /play/, and nindova.html");
