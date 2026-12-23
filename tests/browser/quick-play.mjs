import assert from "node:assert/strict";
import { resolve } from "node:path";
import { webkit } from "@playwright/test";
import { GAMES } from "../../dist/house/salon-catalog.js";
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

const root = resolve(import.meta.dirname, "../..");
const base = process.env.NINDOVA_PREVIEW_BASE?.replace(/^\/+|\/+$/g, "") ?? "";
const harness = await createBrowserEvidenceHarness({
  root,
  previewRoot: resolve(root, "dist"),
  launchOptions: { args: process.platform === "darwin" ? ["--use-angle=metal"] : [] },
}, process.argv.includes("--webkit") ? { launchBrowser: () => webkit.launch() } : {});
const landing = harness.origin + (base ? `/${base}/` : "/");
const house = `${landing}house/`;
const admit = "#audienceDialog[open] #enterHouseButton";
const back = ".game-masthead [data-history-back]";

async function checkDirectory(page, surface) {
  const { width, height } = page.viewportSize();
  await page.evaluate(() => document.fonts.ready);
  const cards = page.locator("#quick-play [data-quick-game]");
  assert.equal(await cards.count(), 8);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await page.screenshot({ path: resolve(root, `artifacts/quick-play/${surface}-${width}.png`), animations: "disabled" });
  const first = await cards.first().boundingBox();
  assert.ok(first && first.y >= 0 && first.y + first.height <= height, `${surface} offers a game before scrolling at ${width}px`);
}

async function launch(page, { id, title, kind }, { fromSite = false, firstVisit = false } = {}) {
  const { width } = page.viewportSize();
  const destination = `${house}#game/${id}`;
  const name = kind === "runner" ? "Diamond Run" : title;
  const card = page.locator(`#quick-play ${fromSite ? "a" : "button"}[data-quick-game="${id}"]`);
  assert.equal(await card.and(page.getByRole(fromSite ? "link" : "button", { name })).count(), 1, `${title} accessible name`);
  assert.ok((await card.innerText()).replace(/\s+/g, " ").toLowerCase().includes(name.toLowerCase()), `${title} visible name`);
  if (fromSite) assert.equal(await card.evaluate((link) => link.href), destination);
  await card.scrollIntoViewIfNeeded();
  assert.ok(await card.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return width >= 44 && height >= 44 && x >= 0 && x + width <= innerWidth
      && element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  }), `${title} has an unobstructed target at ${width}px`);

  if (width < 768) await card.tap();
  else if (kind === "runner" || id === "pattern-court") await card.press("Enter");
  else await card.click();
  await page.waitForURL(destination);
  if (firstVisit) {
    await page.locator(admit).waitFor();
    assert.equal(await page.locator("#audienceTitle").textContent(), title);
    await page.locator(admit).click();
  }
  assert.equal(await page.locator("#gameTitle").textContent(), title);
  assert.equal(await page.locator("#audienceDialog[open]").count(), 0);
  if (kind === "runner") {
    await page.locator("[data-runner-route]").first().waitFor();
    assert.deepEqual(await page.evaluate(() => [window.__house.active, window.__house.runner, sessionStorage.length]), [null, null, 0]);
  } else {
    await page.locator(".game-chamber button:enabled").first().waitFor();
    assert.equal(await page.evaluate(() => window.__house.active?.gameId), id);
    assert.ok(await page.locator(".game-chamber").evaluate((node) => node.getBoundingClientRect().top < innerHeight * .75), `${title} shows the table on entry at ${width}px`);
    if (id === "pallanguzhi") {
      assert.ok(await page.locator(".pallanguzhi-board").evaluate((node) => node.scrollWidth <= node.clientWidth), `All 14 pits fit at ${width}px`);
      for (const pit of await page.locator("button.pallanguzhi-pit").all()) {
        assert.ok((await pit.boundingBox()).width >= 44);
      }
    }
    const rules = page.locator(".table-guide summary");
    await rules.click();
    assert.equal(await page.locator(".table-guide details[open] li").count(), 3);
    await rules.click();
  }
}


async function checkSwitching() {
  const { page, context } = await harness.open({ contextOptions: { viewport: { width: 375, height: 812 } }, target: landing });
  const choose = (id) => page.click(`[data-quick-game="${id}"]`);
  await choose("pattern-court");
  await page.locator(admit).click();
  await page.click("[data-pattern-assist]");
  const saved = await page.evaluate(() => window.__house.active);
  await page.goBack();
  await choose("mirror-forge");
  await page.locator('[data-restore="switch"]').waitFor();
  assert.deepEqual(await page.evaluate(() => window.__house.active), saved);
  await page.click('[data-restore="continue"]');
  assert.deepEqual(await page.evaluate(() => window.__house.active), saved);
  await page.goBack();
  await choose("stack-architect");
  await page.click('[data-restore="switch"]');
  await page.waitForURL(house + "#game/stack-architect");
  await page.click('[data-peg="0"]');
  await page.goto(house + "#game/mirror-forge");
  await page.click("#keepPlayingButton");
  assert.equal(await page.evaluate(() => window.__house.active.selectedPeg), 0);
  await page.goto(house + "#game/mirror-forge");
  await page.click("#leaveTableButton");
  await page.locator(".mirror-stage").waitFor();
  assert.equal(await page.evaluate(() => window.__house.active.gameId), "mirror-forge");
  await page.locator(back).click();

  for (const fromDoor of [false, true]) {
    if (fromDoor) {
      await page.click('[data-category="motion-route"]');
      await page.click('[data-game="sector-sprint"]');
    } else await choose("sector-sprint");
    await page.click('[data-runner-route="action"]');
    await page.locator('#runnerCanvas[data-art="webgl"]').waitFor();
    await page.click("[data-runner-pause]");
    await page.click('[data-overlay] [data-history-back]');
    await page.click("#keepPlayingButton");
    await page.click('[data-overlay] [data-history-back]');
    await page.click("#leaveTableButton");
    await page.locator(fromDoor ? "#categoryTitle" : "#quick-play").waitFor();
  }
  await page.goto(landing);
  await choose("sector-sprint");
  await page.click('[data-runner-route="narrated"]');
  await page.goBack();
  await choose("lantern-ledger");
  await page.locator("[data-cover-memory]").waitFor();
  assert.equal(await page.locator(".runner-restore-banner").count(), 0);
  await context.close();
}

try {
  const rooms = await harness.open({ contextOptions: { viewport: { width: 320, height: 568 } }, target: landing });
  await rooms.page.locator("a[data-multiplayer]").click();
  await rooms.page.waitForURL(landing + "rooms/");
  await rooms.page.locator("#roomGuide").waitFor();
  assert.equal(await rooms.page.locator("[data-create]").isVisible(), false);
  assert.equal(await rooms.page.evaluate(() => document.documentElement.scrollWidth), 320);
  assert.equal(await rooms.page.locator("#roomGuide a").first().evaluate(link => link.href), landing + "docs/downloads/#host-online");
  assert.ok(!harness.requests.some(url => url.endsWith("/rooms/session")));
  await rooms.context.close();
  await checkSwitching();
  console.log("Same-tab restore, switch and paused exits from Quick play and rooms passed.");
  for (const [width, height] of [[320, 568], [375, 812], [1440, 900]]) {
    const contextOptions = { viewport: { width, height }, hasTouch: width < 768, isMobile: width < 768 };
    const site = await harness.open({ contextOptions, target: landing });
    await checkDirectory(site.page, "landing");
    await site.page.click('[data-quick-game="pattern-court"]');
    await site.page.click('#audienceDialog a');
    await site.page.waitForURL(landing);
    for (const [index, game] of GAMES.entries()) {
      // Reuse the same tab so native Back cannot hide a stale recovery marker.
      await launch(site.page, game, { fromSite: true, firstVisit: index === 0 });
      await site.page.goBack();
      await site.page.waitForURL(landing);
    }
    await site.context.close();

    const { page, context } = await harness.open({
      contextOptions, target: house,
      // Plain HTTP on a LAN doesn't expose the secure-context UUID helper.
      adapters: width === 375 ? [() => Object.defineProperty(crypto, "randomUUID", { value: undefined })] : [],
    });
    await page.locator(admit).click();
    await checkDirectory(page, "house");
    for (const game of GAMES) {
      await launch(page, game);
      if (game.id === "pattern-court") {
        await page.locator("[data-pattern-assist]").click();
        await page.locator(back).click();
        await page.locator("#leaveDialog[open] #keepPlayingButton").click();
        await page.locator("[data-pattern-undo]:enabled").waitFor();
        await page.locator(back).click();
        await page.locator("#leaveDialog[open] #leaveTableButton").click();
      } else {
        await page.locator(back).click();
      }
      await page.locator("#quick-play").waitFor();
      assert.deepEqual(await page.evaluate(() => [
        window.__house.active, window.__house.memory.latestByGame, Object.keys(localStorage), sessionStorage.length,
      ]), [null, {}, ["nindova:house:adult-audience:v1"], 0], `${game.title} exits without a reading or saved table`);
    }
    await page.locator('[data-quick-game="pattern-court"]').click();
    await page.locator("[data-pattern-assist]").click();
    await page.reload();
    await page.locator('[data-restore="continue"]').click();
    await page.locator('[data-history-back="home"]').click();
    await page.locator("#leaveTableButton").click();
    await page.locator("#quick-play").waitFor();
    await page.locator('[data-category="pattern-line"]').click();
    await page.locator('[data-game="pattern-court"]').click();
    await page.locator(back).click();
    await page.waitForURL(`${house}#door/pattern-line`);
    await page.locator("#categoryTitle").waitFor();
    await context.close();
  }
  assert.deepEqual(harness.requests.filter((url) => new URL(url).origin !== harness.origin), []);
  assert.deepEqual(harness.errors, []);
  console.log("All eight Quick Play games opened from the landing page and House at 320, 375 and 1440px.");
} finally {
  await harness.close();
}
