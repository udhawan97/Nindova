import assert from "node:assert/strict";
import { resolve } from "node:path";
import { expect } from "@playwright/test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { GAMES } from "../../dist/house/salon-catalog.js";
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

const root = resolve(import.meta.dirname, "../..");
const harness = await createBrowserEvidenceHarness({ root, previewRoot: "dist", rooms: true });

async function checkSurface(page, state) {
  const { width } = page.viewportSize();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${state} fits ${width}px`);
  assert.equal(await page.locator('[role="timer"], [data-score], [data-countdown]').count(), 0);
  assert.deepEqual(await page.evaluate(() => [
    localStorage.getItem("nindova:house:v1"), localStorage.getItem("nindova:house:v2"),
    sessionStorage.getItem("nindova:house:active:v1"),
  ]), [null, null, null], "multiplayer leaves solo progress and the Gallery untouched");
  await page.screenshot({ path: resolve(root, `artifacts/rooms/${state}-${width}.png`), animations: "disabled", fullPage: true });
}

try {
  const origin = harness.origin;
  const rooms = origin + "/rooms/";
  async function visit(url, width, height) {
    const phone = width < 768;
    const { page, context } = await harness.open({ contextOptions: {
      viewport: { width, height }, hasTouch: phone, isMobile: phone,
    } });
    await context.route((url) => url.origin !== origin, (route) => route.abort());
    await page.goto(url);
    return page;
  }

  const host = await visit(origin + "/house/", 1440, 900);
  const guest = await visit(origin + "/", 375, 812);
  const players = [host, guest];
  await host.locator("#enterHouseButton").click();
  await host.locator("a[data-multiplayer]").click();
  await guest.locator("a[data-multiplayer]").tap();
  for (const page of players) await page.waitForURL(rooms);
  await expect(guest.locator("#enterRooms")).toHaveAccessibleName("I am 18 or older");
  await guest.locator("#enterRooms").tap();
  await host.locator("#playerName").fill("Aman");
  await host.locator("[data-create]").click();
  await host.locator('[data-phase="lobby"]').waitFor();
  await expect(host.locator("[data-start]")).toBeDisabled();
  const code = (await host.locator("[data-code]").innerText()).trim();
  assert.match(code, /^[A-Z0-9]{6}$/);
  const invite = rooms + "#" + code;
  assert.equal(await host.locator("[data-invite]").evaluate((link) => link.href), invite);
  const qr = host.locator("img[data-qr]");
  await expect(qr).toHaveAttribute("src", /^data:image/);
  await qr.evaluate((image) => image.decode());
  const png = PNG.sync.read(await qr.screenshot());
  assert.equal(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data, invite);

  const narrow = await visit(invite, 320, 568);
  await narrow.locator("#enterRooms").tap();
  await expect(narrow.locator("#roomCode")).toHaveValue(code);
  await expect(narrow.locator("[data-create]")).toBeHidden();
  await expect(narrow.locator("[data-join]")).toBeVisible();
  await checkSurface(narrow, "invite");
  await narrow.context().close();

  await guest.locator("#playerName").fill("Jas");
  await guest.locator("#roomCode").fill("AB");
  await guest.locator("[data-join]").tap();
  await expect(guest.locator("#roomStatus")).toHaveText("Enter a six-character room code.");
  await guest.locator("#roomCode").fill(code);
  await guest.locator("[data-join]").tap();
  await expect(guest.locator("[data-code]")).toHaveText(code);
  await expect(host.locator("[data-players] li")).toHaveCount(2);
  for (const page of players) await checkSurface(page, "lobby");

  // Fill the room before testing that the bottom row of answers fits on a phone.
  for (let seat = 3; seat <= 6; seat++) {
    const player = await visit(invite, 375, 812);
    await player.locator("#enterRooms").tap();
    await player.locator("#playerName").fill(`Test guest ${seat}`);
    await player.locator("[data-join]").tap();
    await expect(player.locator("[data-code]")).toHaveText(code);
    players.push(player);
  }
  await expect(guest.locator("[data-players] li")).toHaveCount(6);

  for (const [id, winner, name] of [["mirror-forge", host, "Aman"], ["lantern-ledger", guest, "Jas"]]) {
    const game = GAMES.find((game) => game.id === id);
    if (winner === guest) {
      await host.locator("[data-rematch]").click();
      await host.locator(`[data-select-game="${id}"]`).click();
    }
    for (const page of players) await page.locator(`[data-phase="lobby"][data-game="${id}"]`).waitFor();
    if (winner === guest) await expect(guest.locator(".last-winner")).toHaveText("Aman won the last round.");
    await expect(host.locator("[data-start]")).toBeDisabled();
    await Promise.all(players.slice(1).map((page) => page.locator("[data-ready]").tap()));
    await host.locator("[data-start]").click();
    for (const page of players) {
      await page.locator('[data-phase="playing"]').waitFor();
      await page.locator('[data-part="1"]').waitFor();
      if (page === host || page === guest) await checkSurface(page, id);
      if (id === "mirror-forge") await expect(page.locator("[data-answer]").last()).toBeInViewport({ ratio: 1 });
    }
    if (winner === host) {
      const first = game.chapters[0];
      await host.locator(`[data-answer="${(first.answerIndex + 1) % first.choices.length}"]`).click();
      await expect(host.locator("#roomStatus")).toContainText("Not this inscription");
      await guest.locator(`[data-answer="${first.answerIndex}"]`).tap();
      await guest.locator('[data-part="2"]').waitFor();
      await guest.reload();
      await guest.locator('[data-part="2"]').waitFor();
      await expect(host.locator('[data-part="1"]')).toBeVisible();
    }
    for (const [index, chapter] of game.chapters.slice(0, 3).entries()) {
      await winner.locator(`[data-part="${index + 1}"]`).waitFor();
      const answer = winner.locator(`[data-answer="${chapter.answerIndex}"]`);
      if (game.kind === "memory") {
        await expect(answer).toBeDisabled();
        await winner.locator("[data-cover-memory]").tap();
        await answer.tap();
      } else {
        await answer.click();
      }
    }
    for (const page of players) {
      await page.locator('[data-phase="finished"]').waitFor();
      await expect(page.locator("[data-winner]")).toContainText(name);
      if (page === host || page === guest) await checkSurface(page, `${id}-finished`);
    }
  }
  for (const page of players.reverse()) {
    await page.locator("[data-leave]").click();
    await page.locator("#playerName").waitFor();
  }
  assert.deepEqual(harness.requests.filter((url) => new URL(url).origin !== origin), []);
  assert.deepEqual(harness.errors, []);
  console.log("Rooms passed six players, code and QR entry, reconnect, two games and independent wins on desktop and touch Chromium.");
} finally {
  await harness.close();
}
