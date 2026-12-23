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
  launchOptions: { args: process.platform === "darwin" ? ["--use-angle=metal"] : [] },
});

function measureOpening() {
  return new Promise((finish, reject) => {
    const intervals = [];
    let previous;
    function sample(now) {
      if (previous !== undefined) intervals.push(Number((now - previous).toFixed(2)));
      previous = now;
      if (intervals.length === 9 || intervals.length === 84) document.querySelector("[data-move=right]").click();
      if (intervals.length === 45) document.querySelector("[data-move=left]").click();
      const runner = window.__house.runner;
      if (runner.phase !== "running" || runner.paused) return reject(new Error("Inactive sample"));
      if (intervals.length < 120) return requestAnimationFrame(sample);
      if (runner.lane !== 1) return reject(new Error("Steering was not applied"));
      finish(intervals);
    }
    requestAnimationFrame(sample);
  });
}

const samples = [];
try {
  for (const [width, height] of [[1440, 900], [375, 812], [320, 568]]) {
    for (let run = 1; run <= 3; run++) {
      const { context, page } = await harness.open({
        contextOptions: { viewport: { width, height }, serviceWorkers: "block" },
        target: harness.origin + "/house/#game/sector-sprint",
      });
      await page.click("#enterHouseButton");
      await page.click('[data-runner-route="action"]');
      await page.waitForSelector('#runnerCanvas[data-art="webgl"]');
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const intervals = await page.evaluate(measureOpening);
      const sorted = [...intervals].sort((a, b) => a - b);
      samples.push({ width, height, run, p95: sorted[113], worst: sorted.at(-1), intervals });
      await context.close();
    }
  }
  assert.deepEqual(harness.errors, []);
  for (const width of new Set(samples.map((sample) => sample.width))) {
    const p95s = samples.filter((sample) => sample.width === width).map((sample) => sample.p95);
    const median = p95s.sort((a, b) => a - b)[1];
    console.log(`${width}px at 4× CPU slowdown, median p95 ${median} ms`);
    assert.ok(median < 35, `Frame budget exceeded at ${width}px`);
  }
} finally {
  await harness.close();
  await writeFile(resolve(output, "intervals.json"), JSON.stringify(samples, null, 2));
}
