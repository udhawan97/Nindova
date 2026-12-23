import assert from "node:assert/strict";
import { resolve } from "node:path";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import publicFacts from "../../public-facts.json" with { type: "json" };
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

const root = resolve(import.meta.dirname, "../..");
const port = 4189;
const mountPath = process.env.NINDOVA_PREVIEW_BASE?.replace(/^\/+|\/+$/g, "") ?? "";
const harness = await createBrowserEvidenceHarness({ root, previewRoot: resolve(root, "dist"), port });
const context = await harness.context({ viewport: { width: 375, height: 812 } }, [() => {
  class DeniedAudioContext { constructor() { throw new Error("audio unavailable in test"); } }
  Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: DeniedAudioContext });
}]);
const { page, errors, requests } = await harness.page(context);
const prefix = `http://127.0.0.1:${port}/${mountPath ? `${mountPath}/` : ""}`;
const base = `${prefix}play/`;

try {
  await page.goto(prefix);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  const publicCopy = await page.locator("body").innerText();
  assert.match(publicCopy, /Five doors\.\s+Eight authored endings\./);
  assert.ok(publicCopy.includes("no account · no public ranking · no app telemetry"));
  assert.ok(publicCopy.includes("Multiplayer shares your nickname and progress"));
  const rootPath = mountPath ? `/${mountPath}/` : "/";
  const landingLinks = {
    house: await page.locator('a.button-primary').first().getAttribute("href"),
    docs: await page.locator('nav a[href$="/docs/"]').first().getAttribute("href"),
    standalone: await page.locator("a[download]").first().getAttribute("href"),
    release: await page.locator('a[href="https://github.com/udhawan97/Nindova/releases"]').first().getAttribute("href"),
  };
  assert.deepEqual(landingLinks, {
    house: `${rootPath}house/`,
    docs: `${rootPath}docs/`,
    standalone: `${rootPath}nindova.html`,
    release: "https://github.com/udhawan97/Nindova/releases",
  });
  for (const image of await page.locator(".brand-lockup, .house-proof img, .sector-proof img, .night-proof img").all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => element.decode());
  }
  assert.equal(await page.locator(".brand-lockup").count(), 2);
  assert.equal(await page.locator(".table-directory li").count(), 5);
  assert.match(await page.locator('meta[property="og:image"]').getAttribute("content") ?? "", /\/Nindova\/brand\/nindova-og\.png$/);
  for (const href of [landingLinks.house, landingLinks.docs, landingLinks.standalone]) {
    const { page: linkedPage } = await harness.page(context);
    const response = await linkedPage.goto(new URL(href, prefix).href);
    assert.equal(response?.ok(), true);
    await linkedPage.close();
  }
  const houseWorkerSource = await (await context.request.get(`${prefix}house/sw.js`)).text();
  const houseCacheName = houseWorkerSource.match(/const CACHE = "([^"]+)";/)?.[1];
  assert.ok(houseCacheName, "the built House worker declares its cache name");
  assert.match(houseWorkerSource, /await cache\.put\(event\.request, response\.clone\(\)\);/, "runtime cache writes stay inside the fetch lifetime");
  for (const slug of ["privacy-local-state", "architecture"]) {
    const { page: docsPage } = await harness.page(context);
    await docsPage.goto(`${prefix}docs/${slug}/`);
    const docsCopy = await docsPage.locator("main").innerText();
    assert.ok(docsCopy.includes(houseCacheName), `${slug} names the built House cache ${houseCacheName}`);
    assert.match(docsCopy, /the 3D renderer and title artwork are precached/i);
    await docsPage.close();
  }
  const { page: qrPage } = await harness.page(context);
  await qrPage.setContent(`<img id="qr" src="${new URL(`${rootPath}play-qr.svg`, prefix).href}" alt="">`);
  await qrPage.locator("#qr").waitFor({ state: "visible" });
  const qrPng = PNG.sync.read(await qrPage.locator("#qr").screenshot());
  await qrPage.close();
  const decodedQr = jsQR(new Uint8ClampedArray(qrPng.data), qrPng.width, qrPng.height);
  assert.equal(decodedQr?.data, publicFacts.canonicalPlayUrl);
  for (const licensePath of ["licenses/geist-OFL-1.1.txt", "licenses/newsreader-OFL-1.1.txt"]) {
    const license = await page.evaluate((url) => fetch(url).then(async (response) => ({ ok: response.ok, text: await response.text() })), licensePath);
    assert.equal(license.ok, true);
    assert.match(license.text, /SIL OPEN FONT LICENSE Version 1\.1/);
  }

  const houseBase = `${prefix}house/`;
  const houseContext = await harness.context({ viewport: { width: 375, height: 812 } });
  const { page: housePage, errors: houseErrors, requests: houseRequests } = await harness.page(houseContext);
  await housePage.goto(prefix);
  await housePage.evaluate(async () => {
    await caches.open("nindova-house-v17");
    const legacy = await caches.open("nindova-house-v13");
    await legacy.put(
      new Request(`${location.origin}/house/assets/sector-sprint-characters-legacy.png`),
      new Response("old"),
    );
  });
  await housePage.goto(houseBase);
  await housePage.waitForFunction(() => Boolean(window.__house));
  await housePage.click("#enterHouseButton");
  await housePage.waitForFunction(async () => Boolean(await navigator.serviceWorker.ready));
  await housePage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const houseRegistration = await housePage.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cache = await caches.open("nindova-house-v18");
    return { scope: ready.scope, keys, entries: (await cache.keys()).map((request) => request.url) };
  });
  assert.equal(houseRegistration.scope, houseBase);
  assert.ok(houseRegistration.keys.includes("nindova-house-v18"));
  assert.equal(houseRegistration.keys.includes("nindova-house-v13"), false);
  assert.equal(houseRegistration.keys.includes("nindova-house-v17"), false);
  assert.ok(houseRegistration.entries.length > 0);
  for (const selector of ['.wordmark-logo', 'link[rel="apple-touch-icon"]']) {
    const iconUrl = await housePage.locator(selector).evaluate((element) => element.src || element.href);
    assert.ok(houseRegistration.entries.includes(iconUrl), `${selector} is included in the cold House cache`);
  }
  assert.ok(houseRegistration.entries.some(url => /diamond-run-.*\.webp$/.test(url)), 'the complete Chandigarh artwork is precached for the first offline run');
  assert.ok(houseRegistration.entries.every((url) => url.startsWith(houseBase) && !url.includes("assessment-readiness")));
  assert.equal((await houseContext.request.get(`${houseBase}assessment-readiness.js`)).status(), 404);
  assert.doesNotMatch(await (await houseContext.request.get(`${houseBase}sw.js`)).text(), /assessment-readiness/);
  const houseCdp = await houseContext.newCDPSession(housePage);
  await houseCdp.send("Network.enable");
  await houseCdp.send("Network.clearBrowserCache");
  await housePage.close();
  await houseContext.setOffline(true);
  const { page: coldHouse, requests: coldHouseRequests } = await harness.page(houseContext);
  const coldHouseResponse = await coldHouse.goto(houseBase);
  assert.equal(coldHouseResponse?.ok(), true);
  await coldHouse.waitForFunction(() => Boolean(window.__house));
  assert.equal(await coldHouse.locator(".game-door").count(), 5);
  await coldHouse.locator('.wordmark-logo').evaluate((image) => image.decode());
  assert.equal(await coldHouse.locator('.wordmark-logo').evaluate((image) => image.naturalWidth > 0), true);
  assert.equal(await coldHouse.locator("[data-quick-game]").count(), 8);
  await coldHouse.click('[data-quick-game="sector-sprint"]');
  await coldHouse.click("[data-atlas]");
  await coldHouse.waitForSelector(".city-atlas canvas:visible");
  await coldHouse.selectOption("[data-atlas-place]", "8");
  assert.match(await coldHouse.locator("[data-place-fact]").innerText(), /Shivalik/);
  await coldHouse.keyboard.press("Escape");
  await coldHouse.click('[data-runner-route="action"]');
  await coldHouse.waitForSelector("#runnerCanvas");
  assert.ok(houseRegistration.entries.some(url => /sector-sprint-world-.*\.js$/.test(url)), "the lazy WebGL renderer is cached before first use");
  await coldHouse.waitForSelector('#runnerCanvas[data-art="webgl"]');
  await coldHouse.keyboard.press("ArrowRight");
  await coldHouse.waitForFunction(() => window.__house.runner?.x === 1 && window.__house.runner?.distance > 0);
  await coldHouse.click("[data-runner-pause]");
  await coldHouse.click("[data-runner-story]");
  await coldHouse.waitForSelector("[data-step]");
  assert.equal(await coldHouse.evaluate(() => window.__house.runner.narrated), true);

  assert.ok([...houseRequests, ...coldHouseRequests].every((url) => new URL(url).origin === new URL(houseBase).origin));
  assert.deepEqual(houseErrors, []);
  await houseContext.setOffline(false);
  await houseContext.close();

  await page.evaluate(async () => {
    const legacy = await caches.open("nindova-session-v3");
    await legacy.put(new Request(`${location.origin}/legacy-shell`), new Response("old"));
    localStorage.setItem("nindova:test:update-sentinel", "kept");
  });

  await page.goto(`${base}?review=1`);
  await page.waitForFunction(() => Boolean(window.__ct));
  assert.match(await page.locator("body").innerText(), /Nothing to win\. Nothing tracked\. Nothing you can do wrong\./);
  assert.equal(await page.getAttribute('link[rel="manifest"]', "href"), "./manifest.webmanifest");
  const manifest = await page.evaluate(() => fetch("./manifest.webmanifest").then((response) => response.json()));
  assert.deepEqual({ start_url: manifest.start_url, scope: manifest.scope, display: manifest.display }, { start_url: "./", scope: "./", display: "standalone" });
  assert.deepEqual(manifest.icons.map((icon) => icon.purpose), ["any", "any", "any", "maskable"]);
  assert.equal(await page.evaluate(async (icons) => (
    await Promise.all(icons.map((icon) => fetch(icon.src)))
  ).every((response) => response.ok), manifest.icons), true);
  await page.waitForFunction(async () => Boolean(await navigator.serviceWorker.ready));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const registration = await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cache = await caches.open("nindova-session-v5");
    return { scope: ready.scope, keys, entries: (await cache.keys()).map((request) => request.url) };
  });
  assert.equal(registration.scope, base);
  assert.ok(registration.keys.includes("nindova-session-v5"));
  assert.equal(registration.keys.includes("nindova-session-v3"), false);
  assert.ok(registration.entries.every((url) => url.startsWith(base) && !url.includes("night-state") && !url.startsWith("blob:")));
  assert.equal(await page.evaluate(() => localStorage.getItem("nindova:test:update-sentinel")), "kept");

  await page.click("#notNowBtn");
  await page.click("#returnBtn");
  await page.click("#muteBtn");
  await page.click("#beginBtn");
  const firstBoard = await page.evaluate(() => window.__ct.board.id);
  const pair = await page.evaluate(() => window.__ct.legalPairs[0]);
  await page.evaluate((value) => { window.__ct.selectTile(value[0]); window.__ct.selectTile(value[1]); }, pair);
  await page.reload();
  await page.waitForFunction(() => window.__ct.state === "play");
  assert.equal(await page.evaluate(() => window.__ct.board.id), firstBoard);
  assert.equal(await page.evaluate(() => window.__ct.removedTileCount), 2);

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__ct.state === "play");
  await page.evaluate(() => window.__ct.advanceBy(window.__ct.hardCapSeconds));
  await page.waitForFunction(() => window.__ct.state === "rest");
  assert.equal(await page.evaluate(() => window.__ct.endReason), "production-cap");
  await page.reload();
  await page.waitForFunction(() => window.__ct.state === "intake");
  await page.click("#beginBtn");
  await page.evaluate(() => window.__ct.finish());
  await page.waitForFunction(() => window.__ct.state === "end");
  await page.click("#tomorrowBtn");
  assert.equal(await page.evaluate(() => window.__ct.memory.tomorrowIntention.nightId === window.__ct.memory.lastCompleted.nightId), true);

  await context.setOffline(false);
  const { page: portable, errors: portableErrors } = await harness.page(context);
  await portable.goto(`${prefix}nindova.html?review=1`);
  await portable.waitForFunction(() => Boolean(window.__ct));
  assert.equal(await portable.locator('link[rel="manifest"]').count(), 0);
  assert.equal(await portable.locator('link[rel="apple-touch-icon"]').count(), 0, "portable branding retains no install-icon dependency");
  assert.match(await portable.locator('.wordmark-logo').getAttribute('src'), /^data:image\/svg\+xml,/);
  await portable.locator('.wordmark-logo').evaluate((image) => image.decode());
  assert.equal(await portable.evaluate(() => navigator.serviceWorker.controller), null);
  assert.equal(await portable.evaluate(() => Boolean(window.NindovaNight && window.NindovaDawn && window.NindovaRasoi)), true);
  await portable.click("#beginBtn");
  assert.equal(await portable.evaluate(() => window.__ct.board.tiles.length), 36);
  assert.deepEqual(portableErrors, []);
  assert.ok(requests.every((url) => new URL(url).origin === new URL(base).origin));
  assert.deepEqual(errors, []);
  assert.deepEqual(harness.errors, []);
  console.log("House base-path cache migration/cold offline plus Rasoi PWA update, QR, license, resume, denied audio, offline closure, privacy, and standalone checks passed.");
} finally {
  await context.setOffline(false).catch(() => {});
  await harness.close();
}
