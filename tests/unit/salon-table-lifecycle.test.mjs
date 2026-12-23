import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";

const root = resolve(import.meta.dirname, "../..");
const Lifecycle = await import(resolve(root, "apps/house/dist/salon-table-lifecycle.js"));

function create(initial = null) {
  const persisted = [];
  const changed = [];
  let run = 0;
  const lifecycle = Lifecycle.createSalonTableLifecycle({
    initial,
    createRunId: () => `run-${++run}`,
    persist(active) { persisted.push(active); },
    changed(view) { changed.push(view); },
  });
  return { lifecycle, persisted, changed };
}

test("the Grand Salon lifecycle owns Pattern Court construction and chapter advance", () => {
  const { lifecycle, persisted } = create();
  lifecycle.open("pattern-court");
  const first = lifecycle.view().active;
  assert.equal(first.runId, "run-1");
  assert.equal(persisted.at(-1), null, "an untouched game must not preempt the next launch");
  assert.equal(lifecycle.hasMeaningfulProgress(), false);

  assert.equal(lifecycle.interact({ type: "answer", choiceIndex: 0 }).kind, "noop");
  let solved;
  while (lifecycle.view().active.pattern.tray.length) {
    solved = lifecycle.interact({ type: "pattern-assist" });
  }
  assert.equal(solved.kind, "chapter-complete");
  assert.equal(lifecycle.view().active.resolving, true);
  assert.equal(lifecycle.hasMeaningfulProgress(), true);

  const advanced = lifecycle.finishChapter(solved.completedChapter);
  assert.equal(advanced.kind, "advanced");
  assert.equal(lifecycle.view().active.chapter, 1);
  assert.equal(lifecycle.view().active.resolving, false);
  assert.equal(persisted.at(-1).chapter, 1);
});

test("memory gating and focus policy stay inside the lifecycle", () => {
  const { lifecycle } = create();
  lifecycle.open("lantern-ledger");
  assert.equal(lifecycle.view().focusSelector, "[data-cover-memory]");
  assert.equal(lifecycle.interact({ type: "answer", choiceIndex: 0 }).kind, "blocked");
  const covered = lifecycle.interact({ type: "memory", covered: true });
  assert.equal(covered.focusSelector, '[data-answer="0"]');
  assert.equal(lifecycle.view().active.memoryCovered, true);
});

test("restore, runner choice, and runner fail-closed state share one lifecycle", () => {
  const initial = {
    gameId: "mirror-forge",
    chapter: 2,
    runId: "restored",
    memoryCovered: false,
    pegs: [[], [], []],
    selectedPeg: null,
    resolving: false,
    storyBeat: null,
    touched: true,
  };
  const { lifecycle } = create(initial);
  assert.equal(lifecycle.view().restoreDecisionPending, true);
  lifecycle.restore("continue");
  assert.equal(lifecycle.view().restoreDecisionPending, false);

  lifecycle.open("sector-sprint");
  assert.equal(lifecycle.view().pendingRunnerChoice, true);
  assert.equal(lifecycle.view().active, null);
  assert.equal(lifecycle.hasMeaningfulProgress(), false);
  lifecycle.chooseRunnerRoute();
  lifecycle.syncRunner({ ...initial, gameId: "sector-sprint", chapter: 0, runId: "runner" });
  assert.equal(lifecycle.hasMeaningfulProgress(), true);
  lifecycle.syncRunner(null);
  assert.equal(lifecycle.view().active, null);
});

test("Stack move effects retain the truthful source and destination for presentation", () => {
  const { lifecycle } = create();
  lifecycle.open("stack-architect");

  const lifted = lifecycle.interact({ type: "peg", pegIndex: 0 });
  assert.equal(lifted.message, "Disc lifted from the first plinth.");
  const placed = lifecycle.interact({ type: "peg", pegIndex: 1 });

  assert.deepEqual(placed.placedDisk, { from: 0, peg: 1, disk: 1 });
  assert.deepEqual(lifecycle.view().active.pegs, [[2], [1], []]);
});
