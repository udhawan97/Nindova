import assert from "node:assert/strict";
import { resolve } from "node:path";
import { GAMES } from "../../dist/house/salon-catalog.js";
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

const root = resolve(import.meta.dirname, "../..");
const base = process.env.NINDOVA_PREVIEW_BASE?.replace(/^\/+|\/+$/g, "") ?? "";
const harness = await createBrowserEvidenceHarness({ root, previewRoot: resolve(root, "dist") });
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

try {
  for (const [width, height] of [[320, 568], [375, 812], [1440, 900]]) {
    const contextOptions = { viewport: { width, height }, hasTouch: width < 768, isMobile: width < 768 };
    const site = await harness.context(contextOptions);
    for (const [index, game] of GAMES.entries()) {
      // Fresh tabs keep the adult acknowledgement without restoring another table.
      const { page } = await harness.page(site);
      await page.goto(landing);
      if (index === 0) await checkDirectory(page, "landing");
      await launch(page, game, { fromSite: true, firstVisit: index === 0 });
      await page.close();
    }
    await site.close();

    const { page, context } = await harness.open({ contextOptions, target: house });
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
