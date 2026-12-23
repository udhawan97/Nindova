import assert from "node:assert/strict";
import { resolve } from "node:path";
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

const root = resolve(import.meta.dirname, "../..");
const harness = await createBrowserEvidenceHarness({
  root,
  previewRoot: resolve(root, "dist"),
  // The full Chromium channel delivers real focus changes between headless tabs.
  launchOptions: {
    channel: "chromium",
    args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
  },
});
const game = harness.origin + "/house/#game/sector-sprint";
const districts = [
  "Sector 8",
  "Sector 9",
  "Sector 10",
  "Sector 11",
  "Sector 17",
  "Capitol Complex",
  "Mohali",
  "Panchkula",
  "Sukhna Lake",
];
const state = (page) => page.evaluate(() => window.__house.runner);
const gallery = (page) =>
  page.evaluate(() => window.__house.memory.latestByGame["sector-sprint"]);
const step = "[data-step]";
const finish = "[data-finish]";

async function checkPendingChoice(page) {
  assert.deepEqual(
    await page.evaluate(() => [
      window.__house.active,
      window.__house.runner,
      sessionStorage.getItem("nindova:house:active:v1"),
    ]),
    [null, null, null],
    "admission and route setup never start or reserve a run",
  );
}

async function open({ reduce = false, clock = false, adapters = [] } = {}) {
  const context = await harness.context(
    {
      viewport: { width: 320, height: 568 },
      reducedMotion: reduce ? "reduce" : "no-preference",
    },
    adapters,
  );
  const { page } = await harness.page(context);
  if (clock) await page.clock.install();
  await page.goto(game);
  await checkPendingChoice(page);
  await page.click("#enterHouseButton");
  await page.waitForSelector("#runStart");
  return page;
}

async function keyboardStep(page, selector) {
  await page.waitForFunction(
    (selector) => document.activeElement?.matches(selector),
    selector,
    { timeout: 3000 },
  );
  await page.keyboard.press("Enter");
}

async function wardrobe(page, { preview = true } = {}) {
  const button = page.locator("[data-dress]");
  const picker = page.locator(".run-dressing");
  await button.press("Enter");
  if (preview) {
    const swatch = picker.locator('[value="lake"]');
    assert.equal(
      await swatch.evaluate((e) => getComputedStyle(e).opacity),
      "1",
    );
    assert.match(
      await swatch.evaluate(
        (e) => getComputedStyle(e.parentElement, "::after").content,
      ),
      /Sukhna/,
    );
    const turn = picker.locator("[data-rotate]");
    await turn.press("Enter");
    assert.equal(await turn.innerText(), "Front view");
    await picker.locator('[value="aman"]').check();
    await page.keyboard.press("Escape");
    await picker.waitFor({ state: "detached" });
    assert.match(
      await button.textContent(),
      /Gurpreet/,
      "cancel preserves the choice",
    );
    await button.press("Enter");
  } else await page.waitForSelector(".run-dressing.without-preview");
  await picker.locator('[value="harjit"]').check();
  await picker.locator('[value="lake"]').check();
  assert.match(
    await picker.locator("[data-bio]").textContent(),
    /walking group/,
  );
  assert.ok(await picker.evaluate((e) => e.scrollWidth <= e.clientWidth));
  await picker.locator("[data-apply]").press("Enter");
  await picker.waitFor({ state: "detached" });
  assert.match(await button.getAttribute("aria-label"), /Harjit, Sukhna/);
  assert.equal(await state(page), null);
}
async function atlasPractice(page) {
  await page.locator("[data-atlas]").press("Enter");
  const dialog = page.getByRole("dialog");
  const place = dialog.locator("[data-atlas-place]");
  for (const [i, district] of districts.entries())
    assert.ok(
      (await place.locator(`option[value="${i}"]`).textContent()).includes(
        district,
      ),
      `atlas offers ${district}`,
    );
  await place.selectOption("5");
  assert.match(await place.locator("option:checked").innerText(), /Capitol/i);
  await dialog.locator("[data-atlas-practice]").press("Enter");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await page.inputValue("#runStart"), "5");
  assert.equal(await state(page), null, "choosing a district waits for a mode");
  await page.locator('[data-runner-route="narrated"]').press("Enter");
  await page.waitForSelector(step);
  assert.equal((await state(page)).practice, true);
  assert.equal(
    await page.locator(".runner-story h2").innerText(),
    districts[5],
  );
}

async function takeNext(page, boost, dish) {
  const take = page.locator("[data-take]");
  for (let i = 0; i < 80 && !(await take.count()); i++)
    await keyboardStep(page, step);
  const before = await state(page);
  assert.match(await page.locator(".runner-story").innerText(), dish);
  await take.press("Enter");
  const after = await state(page);
  assert.equal(after.boost, boost);
  assert.equal(after.index, before.index, "a pickup never skips an obstacle");
  assert.deepEqual(after.beat, before.beat);
  assert.equal(await take.count(), 0, "each pickup is offered only once");
  return after;
}

async function textPowerups(page, mode) {
  await page.selectOption("#runCourse", "classic");
  const route = mode === "city" ? "narrated" : "night-story";
  await page.locator(`[data-runner-route="${route}"]`).press("Enter");
  await page.waitForSelector(step);
  assert.equal((await state(page)).boost, null);
  const spring = await takeNext(page, "spring", /Chole\s+Bhature/i);
  assert.equal(spring.distance, 60);
  assert.equal(spring.beat.kind, "jump");
  await keyboardStep(page, step);
  assert.equal((await state(page)).boost, null);
  await takeNext(page, "guard", /Aloo\s+Paratha/i);
  await keyboardStep(page, step);
  assert.equal((await state(page)).boost, "guard", "safe moves keep the guard");
  if (mode === "zombie") {
    const pulse = await takeNext(page, "pulse", /Golgappa/i);
    assert.equal(pulse.beat.kind, "zombie");
    assert.equal(pulse.beat.armor, 2);
    assert.doesNotMatch(await page.locator(step).innerText(), /twice/i);
    await keyboardStep(page, step);
    assert.equal((await state(page)).boost, null, "pulse replaces the guard");
  }
}

async function textJourney(page, mode, pattern, practice) {
  await page.selectOption("#runCourse", pattern);
  if (practice !== undefined)
    await page.selectOption("#runStart", String(practice));
  const reduced = await page.locator("[data-read]").count();
  const route = mode === "city" ? "narrated" : "night-story";
  await page
    .locator(
      reduced ? `[data-read="${mode}"]` : `[data-runner-route="${route}"]`,
    )
    .press("Enter");
  await page.waitForSelector(step);
  const start = await state(page);
  assert.equal(start.mode, mode);
  assert.equal(start.pattern, pattern);
  assert.equal(start.practice, practice !== undefined);
  assert.equal(start.narrated, true);
  assert.equal(await page.locator("canvas").count(), 0);
  const visited = new Set();
  const actions = new Set();
  let gates = 0;
  for (let i = 0; i < 80 && (await page.locator(step).count()); i++) {
    const district = await page.locator(".runner-story h2").innerText();
    visited.add(district);
    const { beat, boost } = await state(page);
    assert.equal(boost, null, "default steps skip optional pickups");
    actions.add(beat.kind);
    const prompt = await page.locator(step).innerText();
    assert.match(
      prompt,
      {
        jump: /jump/i,
        slide: /slide/i,
        turn: /turn (left|right)/i,
        dodge: /lane/i,
        diamond: /light/i,
        zombie: /fire/i,
      }[beat.kind],
    );
    if (beat.kind === "zombie" && beat.armor === 2)
      assert.match(prompt, /twice/i);
    if (beat.kind === "diamond") {
      const owner = {
        "Chowk diamond": "Sector 9",
        "Market diamond": "Sector 11",
        "Fountain diamond": "Sector 17",
        "Open Hand diamond": "Capitol Complex",
        "Sukhna crown": "Sukhna Lake",
      };
      assert.equal(district, owner[beat.name]);
      gates++;
    }
    await keyboardStep(page, step);
    assert.equal((await state(page)).index, start.index + i + 1);
  }
  assert.equal(await page.locator(finish).count(), 1);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  if (practice !== undefined) {
    assert.deepEqual(
      [...visited],
      [districts[practice]],
      "practice stops before the next district",
    );
    assert.match(await page.locator(finish).innerText(), /leave practice/i);
    await keyboardStep(page, finish);
    assert.equal(await gallery(page), undefined);
    assert.equal(await page.evaluate(() => window.__house.active), null);
  } else {
    assert.deepEqual([...visited], districts);
    assert.equal(gates, 5);
    assert.equal(actions.has("zombie"), mode === "zombie");
    for (const action of ["jump", "slide", "turn", "dodge"])
      assert.ok(actions.has(action));
    assert.equal(
      await gallery(page),
      undefined,
      "no result before the closing action",
    );
    await keyboardStep(page, finish);
    await page.waitForSelector(".curtain-call");
    const result = await gallery(page);
    assert.equal(result.gameVersion, "4.0.0");
    assert.deepEqual(result.completionFacts, {
      authoredChapters: 5,
      finalChapter: "Sukhna Lake",
    });
    assert.doesNotMatch(
      JSON.stringify(result),
      /"(?:hits|distance|elapsedMs|pattern|lane|practice|shot|boost|lastPadAt)"/,
    );
  }
}

async function checkHeld(page) {
  const before = await state(page);
  assert.ok(before.paused);
  await page.clock.fastForward(601000);
  assert.deepEqual(
    await state(page),
    before,
    "suspension protects both the route and elapsed budget",
  );
}

async function checkClosed(page) {
  await page.waitForSelector(".curtain-call");
  assert.match(await page.locator(".curtain-call").innerText(), /has closed/i);
  assert.equal(await gallery(page), undefined);
  assert.equal(
    await page.evaluate(() =>
      sessionStorage.getItem("nindova:house:active:v1"),
    ),
    null,
  );
}

try {
  const setup = await open({ reduce: true, clock: true });
  await setup.clock.fastForward(601000);
  await checkPendingChoice(setup);
  assert.equal(await setup.locator("#runStart").count(), 1);
  await setup.selectOption("#runCourse", "switchback");
  await setup.emulateMedia({ reducedMotion: "no-preference" });
  await setup.waitForSelector('[data-runner-route="action"]');
  await setup.emulateMedia({ reducedMotion: "reduce" });
  await setup.waitForSelector('[data-read="city"]');
  await checkPendingChoice(setup);
  await keyboardStep(setup, '[data-read="city"]');
  await setup.waitForSelector(step);
  assert.equal((await state(setup)).pattern, "switchback");
  await setup.clock.fastForward(600001);
  await checkClosed(setup);
  await setup.context().close();

  const atlas = await open();
  await atlas.emulateMedia({ forcedColors: "active" });
  await wardrobe(atlas);
  await atlas.emulateMedia({ forcedColors: "none" });
  await atlasPractice(atlas);
  assert.deepEqual((await state(atlas)).style, {
    person: "harjit",
    kit: "lake",
  });
  assert.match(await atlas.locator(".runner-story").textContent(), /Harjit/);
  assert.match(
    await atlas.locator(".runner-story").textContent(),
    /Chandi Mandir/,
  );
  await atlas.context().close();

  for (const mode of ["city", "zombie"]) {
    const page = await open();
    await textPowerups(page, mode);
    await page.context().close();
  }

  for (const [mode, pattern] of [
    ["city", "classic"],
    ["zombie", "switchback"],
  ]) {
    const page = await open({ reduce: mode === "zombie" });
    await textJourney(page, mode, pattern);
    await page.context().close();
  }

  const practice = await open({ reduce: true });
  for (const i of districts.keys()) {
    if (i) await practice.goto(game);
    await textJourney(
      practice,
      i % 2 ? "zombie" : "city",
      i % 2 ? "classic" : "switchback",
      i,
    );
  }
  await practice.context().close();

  const fallback = await open({
    clock: true,
    adapters: [
      () => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (id, ...args) {
          return id === "webgl2" ? null : get.call(this, id, ...args);
        };
      },
    ],
  });
  await wardrobe(fallback, { preview: false });
  await fallback.click('[data-runner-route="zombie"]');
  await fallback.waitForSelector(step);
  assert.match(
    await fallback.locator(".runner-story").innerText(),
    /3D is unavailable/,
  );
  assert.equal((await state(fallback)).mode, "zombie");
  assert.equal((await state(fallback)).style.person, "harjit");
  await fallback.click("[data-runner-pause]");
  await checkHeld(fallback);
  await fallback.click("[data-runner-pause]");
  await keyboardStep(fallback, step);
  await fallback.clock.fastForward(600001);
  await checkClosed(fallback);
  await fallback.context().close();

  const page = await open({ clock: true });
  await page.click('[data-runner-route="action"]');
  await page.waitForSelector('#runnerCanvas[data-art="webgl"]');
  await page.keyboard.press("p");
  await page.waitForSelector("[data-resume]");
  await checkHeld(page);
  await page.click("[data-resume]");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  const other = await harness.page(page.context());
  await other.page.bringToFront();
  assert.equal(await page.evaluate(() => document.hasFocus()), false);
  await checkHeld(page);
  await page.bringToFront();
  assert.equal((await state(page)).paused, false);
  await other.page.close();

  // Headless Chromium keeps the document visible across tabs. Exercise the
  // visibility handler independently of blur using the House capability adapter.
  for (const hide of [true, false]) {
    await page.evaluate((hidden) => {
      if (hidden)
        Object.defineProperty(document, "hidden", {
          value: true,
          configurable: true,
        });
      else delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    }, hide);
    if (hide) await checkHeld(page);
    else assert.equal((await state(page)).paused, false);
  }
  await page.click(".game-masthead [data-history-back]");
  await page.waitForSelector("#leaveDialog[open]");
  await checkHeld(page);
  await page.click("#keepPlayingButton");
  assert.equal((await state(page)).paused, false);
  await page.waitForSelector("[data-retry]");
  await page.click("[data-assist]");
  await page.keyboard.press("p");
  const held = await state(page);
  assert.equal(held.index, 1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector(step);
  const switched = await state(page);
  for (const k of [
    "index",
    "distance",
    "pattern",
    "mode",
    "elapsedMs",
    "lane",
    "chapter",
  ])
    assert.equal(switched[k], held[k], k);
  assert.equal(switched.narrated, true);
  await page.reload();
  await page.waitForSelector(".runner-restore-banner");
  assert.equal(await gallery(page), undefined);
  assert.equal(await state(page), null);
  await page.context().close();

  // Sector 9 starts in the clear lane. Let the bend pass, take its assist,
  // then miss the left diamond at the exact district boundary.
  const gate = await open();
  await gate.selectOption("#runStart", "1");
  await gate.click('[data-runner-route="action"]');
  await gate.waitForSelector("[data-retry]");
  assert.equal((await state(gate)).beat.kind, "turn");
  await gate.click("[data-assist]");
  await gate.waitForSelector("[data-retry]");
  const missed = await state(gate);
  assert.equal(missed.beat.name, "Chowk diamond");
  assert.equal(missed.phase, "retry");
  assert.equal(await gate.locator(finish).count(), 0);
  await gate
    .locator("#runnerCanvas")
    .evaluate((canvas) =>
      canvas
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context")
        .loseContext(),
    );
  await gate.waitForSelector(step);
  const restored = await state(gate);
  assert.equal(restored.index, missed.index);
  assert.equal(restored.distance, missed.distance);
  assert.ok(restored.elapsedMs >= missed.elapsedMs);
  await keyboardStep(gate, step);
  await keyboardStep(gate, finish);
  assert.equal(await gallery(gate), undefined);
  await gate.context().close();

  const retry = await open({ clock: true });
  await retry.click('[data-runner-route="zombie"]');
  await retry.waitForSelector("[data-retry]");
  await retry.click("[data-assist]");
  assert.equal((await state(retry)).index, 1);
  await retry.waitForSelector("[data-retry]");
  await retry.clock.fastForward(600001);
  await checkClosed(retry);
  await retry.context().close();

  assert.ok(
    harness.requests.every((url) => new URL(url).origin === harness.origin),
  );
  assert.deepEqual(harness.errors, []);
  console.log(
    "Diamond Run atlas, powerups, keyboard completion, district practice, WebGL fallback, reduced motion, suspension, reload and boundary checks passed.",
  );
} finally {
  await harness.close();
}
