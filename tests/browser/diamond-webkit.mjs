import assert from "node:assert/strict";
import { resolve } from "node:path";
import { webkit } from "@playwright/test";
import { createBrowserEvidenceHarness } from "./evidence-harness.mjs";

// Exercise a cold city build repeatedly. A single playthrough can miss a
// WebKit process exit while creating thousands of road triangles.
const root = resolve(import.meta.dirname, "../..");
const harness = await createBrowserEvidenceHarness(
  { root, previewRoot: resolve(root, "dist") },
  { launchBrowser: (options) => webkit.launch(options) },
);
try {
  for (let i = 0; i < 16; i++) {
    const phone = i % 4 < 2,
      mode = i % 2 ? "zombie" : "action";
    const { page, context } = await harness.open({
      contextOptions: {
        viewport: phone
          ? { width: 390, height: 844 }
          : { width: 1280, height: 740 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "no-preference",
      },
      target: harness.origin + "/house/#game/sector-sprint",
      pageOptions: { errorPrefix: mode + " " },
    });
    try {
      await page.click("#enterHouseButton");
      const person = ["gurpreet", "aman", "harjit"][i % 3],
        kit = ["amaltas", "rose", "lake"][Math.floor(i / 3) % 3];
      await page.click("[data-dress]");
      await page.waitForSelector("[data-rotate]:visible");
      await page.check(`[name="person"][value="${person}"]`);
      await page.check(`[name="kit"][value="${kit}"]`);
      await page.click("[data-apply]");
      await page.waitForSelector(".run-dressing", { state: "detached" });
      await page.click("[data-atlas]");
      await page.waitForSelector(".city-atlas canvas:visible");
      await page.selectOption("[data-atlas-place]", "4");
      await page.click("[data-atlas-practice]");
      await page.click('[data-runner-route="' + mode + '"]');
      await page.waitForSelector('#runnerCanvas[data-art="webgl"]', {
        timeout: 15000,
      });
      await page.waitForFunction(() => window.__house.runner.distance >= 415);
      await page.click("[data-runner-pause]");
      await page.click("[data-runner-story]");
      await page.waitForSelector("[data-step]");
      const state = await page.evaluate(() => window.__house.runner);
      assert.deepEqual(state.style, { person, kit });
      assert.ok(
        state.narrated &&
          state.practice &&
          state.paused &&
          state.distance >= 415,
      );
      if (i < 4) {
        for (
          let step = 0;
          step < 18 && (await page.locator("[data-step]").count());
          step++
        ) {
          if (await page.locator("[data-take]").count())
            await page.click("[data-take]");
          await page.click("[data-step]");
        }
        await page.click("[data-finish]");
        assert.equal(await page.evaluate(() => window.__house.runner), null);
      }
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(harness.errors, []);
  assert.ok(
    harness.requests.every((url) => new URL(url).origin === harness.origin),
  );
  console.log(
    "WebKit passed 16 fresh city starts and 4 assisted practice runs.",
  );
} finally {
  await harness.close();
}
