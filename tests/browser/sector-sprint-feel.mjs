import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

const root = resolve(import.meta.dirname, "../..");
const output = resolve(root, "artifacts/chandigarh-redesign");
await mkdir(output, { recursive: true });
const harness = await createBrowserEvidenceHarness({
  root,
  previewRoot: resolve(root, "dist"),
  // Chromium's macOS headless shell otherwise defaults to a CPU-only
  // SwiftShader renderer even on Metal-capable Macs.
  launchOptions: {
    headless: true,
    args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
  },
});

// Read only the public snapshot. Every action travels through the canvas
// keyboard handler or an on-screen button, never through an engine shortcut.
function steer({ touch }) {
  return new Promise((resolvePlay, reject) => {
    const frames = [],
      districts = new Set(),
      actions = [],
      gates = [],
      snacks = new Set(),
      threats = new Set();
    // A software renderer can advance slowly. Fail on a lack of progress
    // and still require arrival within the game's foreground budget.
    const stalled = () =>
      reject(new Error("Tricity run stalled: " + JSON.stringify(window.__house.runner)));
    let end = setTimeout(stalled, 30_000);
    let checkpoint = 0;
    const keys = {
      left: "ArrowLeft",
      right: "ArrowRight",
      jump: "ArrowUp",
      slide: "ArrowDown",
      fire: "f",
    };
    const canvas = document.querySelector("#runnerCanvas");
    let prev = 0,
      acted = -1,
      saved = false,
      boosted = false;
    function press(move) {
      actions.push(move);
      if (touch) document.querySelector('[data-move="' + move + '"]').click();
      else
        for (const type of ["keydown", "keyup"])
          canvas.dispatchEvent(
            new KeyboardEvent(type, {
              key: keys[move],
              bubbles: true,
              cancelable: true,
            }),
          );
    }
    function play(t) {
      try {
        const s = window.__house.runner;
        if (!s || s.narrated || s.phase === "retry" || s.paused)
          throw new Error("Unexpected interruption: " + JSON.stringify(s));
        if (s.distance >= checkpoint + 10) {
          checkpoint = s.distance;
          clearTimeout(end);
          end = setTimeout(stalled, 30_000);
        }
        if (prev) frames.push(t - prev);
        prev = t;
        districts.add(document.querySelector("[data-district]").textContent);
        if (s.beat?.kind === "zombie" && s.hits === s.beat.armor)
          threats.add(s.index);
        if (s.rescued) saved = true;
        if (s.boostedJump) boosted = true;
        if (s.boost) snacks.add(s.boost);
        if (s.chapter > gates.length) gates.push(s.chapter);
        if (s.phase === "arrived") {
          clearTimeout(end);
          frames.sort((a, b) => a - b);
          resolvePlay({
            actions,
            districts: [...districts],
            gates,
            snacks: [...snacks],
            saved,
            boosted,
            threatsCleared: threats.size,
            frames: frames.length,
            p95: frames[Math.ceil(frames.length * 0.95) - 1],
            elapsedMs: s.elapsedMs,
            mode: s.mode,
            pattern: s.pattern,
            index: s.index,
          });
          return;
        }
        if (s.pad) {
          if (s.lane !== s.pad.lane)
            press(s.lane < s.pad.lane ? "right" : "left");
          requestAnimationFrame(play);
          return;
        }
        const b = s.beat;
        // Exercise a real guard rescue in the first gallery crossing.
        if (!touch && b.at === 245 && s.boost === "guard") acted = s.index;
        if (
          s.index !== acted &&
          b.at - s.distance <= (b.kind === "zombie" ? 13 : 6)
        ) {
          if (b.kind === "turn") press(b.lane < 0 ? "left" : "right");
          else if (b.kind === "jump" || b.kind === "slide") press(b.kind);
          else {
            for (let n = 0; n < Math.abs(s.lane - b.lane); n++)
              press(s.lane < b.lane ? "right" : "left");
          }
          acted = s.index;
        }
        if (
          b.kind === "zombie" &&
          acted === s.index &&
          s.hits < b.armor &&
          !s.shot &&
          !s.fireQueued
        )
          press("fire");
        requestAnimationFrame(play);
      } catch (error) {
        clearTimeout(end);
        reject(error);
      }
    }
    requestAnimationFrame(play);
  });
}

async function run(mode, pattern, viewport) {
  const touch = mode === "zombie";
  const { page, context } = await harness.open({
    contextOptions: {
      viewport,
      hasTouch: touch,
      reducedMotion: "no-preference",
    },
    adapters: [
      () =>
        localStorage.setItem("nindova:house:adult-audience:v1", "acknowledged"),
    ],
    target: harness.origin + "/house/#game/sector-sprint",
    pageOptions: { errorPrefix: mode + " " },
  });
  const shot = (label) =>
    page.screenshot({ path: resolve(output, mode + "-" + label + ".png") });
  try {
    await page.selectOption("#runCourse", pattern);
    await shot("cover");
    if (touch) {
      await page.tap("[data-dress]");
      await page.waitForSelector("[data-rotate]:visible");
      await page.tap('[name="person"][value="aman"]');
      await page.tap('[name="kit"][value="rose"]');
      await shot("wardrobe");
      await page.tap("[data-apply]");
      await page.waitForSelector(".run-dressing", { state: "detached" });
    }
    await page.click(
      '[data-runner-route="' + (touch ? "zombie" : "action") + '"]',
    );
    await page.waitForSelector('#runnerCanvas[data-art="webgl"]', {
      timeout: 15000,
    });
    assert.deepEqual(
      await page.evaluate(() => window.__house.runner.style),
      touch
        ? { person: "aman", kit: "rose" }
        : { person: "gurpreet", kit: "amaltas" },
    );
    await shot("start");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      viewport.width,
    );
    const targets = await page.locator("[data-move]").evaluateAll((buttons) =>
      buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width >= 44 &&
          r.height >= 44 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.bottom <= innerHeight
        );
      }),
    );
    assert.equal(targets.length, touch ? 5 : 4);
    assert.ok(
      targets.every(Boolean),
      "the controls are all on screen and at least 44px in each dimension",
    );
    const result = page.evaluate(steer, { touch });
    const photos = (async () => {
      for (const [at, name] of [
        [51, "market"],
        [61, "spring"],
        [182, "chowk"],
        [221, "bus"],
        [255, "museum"],
        [344, "college"],
        [454, "plaza"],
        [487, "food"],
        [645, "assembly"],
        [899, "mohali"],
        [1036, "garden"],
        [1157, "rock-garden"],
        [1204, "lake"],
        [1365, "crown"],
      ]) {
        await page.waitForFunction(
          (d) => window.__house.runner?.distance >= d,
          at,
          { timeout: 100_000 },
        );
        console.log(mode, name);
        await shot(name);
      }
    })();
    const [journey] = await Promise.all([result, photos]);
    assert.ok(journey.elapsedMs < 600_000, "arrival within ten foreground minutes");
    await page.waitForSelector("[data-finish]");
    await page.waitForTimeout(680); // Capture the final lake composition after the camera settles.
    await shot("finish");
    assert.match(
      await page.locator("[data-overlay]").textContent(),
      touch ? /Aman/ : /Gurpreet/,
    );
    console.log(
      mode,
      pattern,
      "rendered frames",
      journey.frames,
      "p95 interval",
      journey.p95.toFixed(1),
      "ms",
    );
    assert.equal(journey.boosted, true);
    assert.deepEqual(
      journey.snacks,
      touch ? ["spring", "guard", "pulse"] : ["spring", "guard"],
    );
    if (!touch) assert.equal(journey.saved, true);
    assert.equal(journey.mode, mode);
    assert.equal(journey.pattern, pattern);
    assert.deepEqual(journey.gates, [1, 2, 3, 4, 5]);
    assert.deepEqual(journey.districts, [
      "Sector 8",
      "Sector 9",
      "Sector 10",
      "Sector 11",
      "Sector 17",
      "Capitol Complex",
      "Mohali",
      "Panchkula",
      "Sukhna Lake",
    ]);
    assert.equal(journey.threatsCleared, touch ? 20 : 0);
    assert.equal(journey.actions.includes("fire"), touch);
    for (const action of ["jump", "slide", "left", "right"])
      assert.ok(journey.actions.includes(action));
    await page.click("[data-finish]");
    await page.waitForSelector(".curtain-call");
    const record = await page.evaluate(
      () => window.__house.memory.latestByGame["sector-sprint"],
    );
    assert.equal(record.gameVersion, "4.0.0");
    assert.equal(record.completionFacts.finalChapter, "Sukhna Lake");
    assert.doesNotMatch(
      await page.evaluate(() => localStorage.getItem("nindova:house:v2")),
      /"(?:practice|pattern|x|lane|hits|distance|elapsedMs|fireQueued|boost|lastPadAt|laneOrigin|laneElapsed|shotTarget|person|kit)"/,
    );
    return { viewport, ...journey };
  } catch (error) {
    await shot("failure");
    console.error(mode, await page.locator("body").innerText(), harness.errors);
    throw error;
  } finally {
    await context.close();
  }
}

async function recovery() {
  const { page, context } = await harness.open({
    contextOptions: {
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      reducedMotion: "no-preference",
    },
    adapters: [
      () =>
        localStorage.setItem("nindova:house:adult-audience:v1", "acknowledged"),
    ],
    target: harness.origin + "/house/#door/motion-route",
    pageOptions: { errorPrefix: "recovery " },
  });
  const snapshot = () => page.evaluate(() => window.__house.runner);
  try {
    await page.tap('[data-game="sector-sprint"]');
    await page.tap('[data-runner-route="action"]');
    const canvas = await page.waitForSelector(
      '#runnerCanvas[data-art="webgl"]',
      { timeout: 15000 },
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
    const suggestion = page.locator("[data-suggested]");
    assert.equal(await suggestion.getAttribute("data-move"), "right");
    const cdp = await context.newCDPSession(page);
    const pointer = (type, x) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x === undefined ? [] : [{ x, y: 305 }],
      });
    await pointer("touchStart", 100);
    await pointer("touchMove", 200);
    await pointer("touchCancel");
    assert.equal((await snapshot()).lane, 0);
    await page.waitForSelector("[data-retry]");
    const miss = await snapshot();
    assert.equal(miss.phase, "retry");
    assert.equal(miss.chapter, 0);
    await page.screenshot({ path: resolve(output, "retry-320.png") });
    await page.goBack();
    await page.tap("#keepPlayingButton");
    await page.goForward();
    await page.waitForFunction(
      () => history.state?.nindovaHouseParentView === "category",
    );
    assert.ok(
      await canvas.evaluate((node) => node.isConnected),
      "Forward keeps the live renderer",
    );
    assert.equal((await snapshot()).phase, "retry");
    await page.tap(".game-masthead [data-history-back]");
    await page.waitForSelector("#leaveDialog[open]");
    await page.tap("#keepPlayingButton");
    await page.tap("[data-retry]");
    const replay = await snapshot();
    assert.equal(replay.index, miss.index);
    assert.ok(replay.distance < miss.distance);
    await pointer("touchStart", 100);
    await pointer("touchMove", 200);
    await pointer("touchEnd");
    assert.equal(
      (await snapshot()).lane,
      1,
      "a swipe steers through the reopened gap",
    );
    assert.equal(
      await page.locator("[data-cue]").getAttribute("data-status"),
      "set",
    );
    assert.equal(await suggestion.count(), 0);
    await page.waitForFunction(
      (i) => window.__house.runner.index > i,
      miss.index,
    );
    await page.waitForSelector('[data-suggested][data-move="jump"]');
    assert.equal(await page.locator("[data-prompt]").textContent(), "Jump now");
    await page.waitForSelector("[data-assist]");
    const jump = await snapshot();
    assert.equal(jump.beat.kind, "jump");
    await page.tap("[data-assist]");
    const assisted = await snapshot();
    assert.equal(assisted.index, jump.index + 1);
    assert.equal(assisted.phase, "running");
    assert.equal(assisted.chapter, jump.chapter);
    assert.equal(
      await page.evaluate(
        () => window.__house.memory.latestByGame["sector-sprint"],
      ),
      undefined,
    );
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.keyboard.press("ArrowLeft");
    assert.equal((await snapshot()).lane, 0);
    await page.screenshot({ path: resolve(output, "landscape-1280.png") });
    await page.waitForFunction(
      (i) => window.__house.runner.index > i,
      assisted.index,
    );
  } finally {
    await context.close();
  }
}
async function heldTrigger(touch) {
  const { page, context } = await harness.open({
    contextOptions: {
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      reducedMotion: "no-preference",
    },
    adapters: [
      () =>
        localStorage.setItem("nindova:house:adult-audience:v1", "acknowledged"),
    ],
    pageOptions: { errorPrefix: "armour " },
  });
  try {
    if (touch) {
      // The first target arrives in 1.26 game seconds. CDP latency must not consume that window.
      const now = Date.now();
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now + 1000);
    }
    await page.goto(harness.origin + "/house/#game/sector-sprint");
    await page.selectOption("#runStart", "5");
    await page.tap('[data-runner-route="zombie"]');
    await page.waitForSelector('[data-suggested][data-move="fire"]');
    if (!touch) {
      await page.keyboard.down("f");
      await page.waitForFunction(() => window.__house.runner.hits === 2);
      await page.keyboard.up("f");
      assert.equal(
        await page.locator("[data-prompt]").textContent(),
        "Path clear",
      );
      return;
    }
    const cdp = await context.newCDPSession(page);
    const box = await page.locator('[data-move="fire"]').boundingBox();
    const down = () =>
      cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: box.x + 15, y: box.y + 15 }],
      });
    await down();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await page.clock.runFor(320);
    assert.ok(await page.evaluate(() => window.__house.runner.time > 0.29));
    assert.equal(await page.evaluate(() => window.__house.runner.hits), 0);
    await down();
    await page.clock.runFor(640);
    assert.equal(await page.evaluate(() => window.__house.runner.hits), 2);
    assert.equal(await page.evaluate(() => window.__house.runner.shot), 0);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    assert.equal(
      await page.evaluate(() => window.__house.runner.shot),
      0,
      "release never fires a third time",
    );
  } finally {
    await context.close();
  }
}

try {
  // Give each run its own rendering budget, as it has in a single game tab.
  const results = [
    await run("city", "classic", { width: 1440, height: 900 }),
    await run("zombie", "switchback", { width: 375, height: 812 }),
  ];
  await writeFile(
    resolve(output, "performance.json"),
    JSON.stringify(results, null, 2),
  );
  await recovery();
  await heldTrigger(false);
  await heldTrigger(true);
  assert.deepEqual(harness.errors, []);
  assert.ok(
    harness.requests.every((url) => new URL(url).origin === harness.origin),
  );
} finally {
  await harness.close();
}
