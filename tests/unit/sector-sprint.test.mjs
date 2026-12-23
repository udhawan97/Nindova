import assert from "node:assert/strict";
import test from "node:test";
import {
  GATES,
  JOURNEY_BOUNDARY_MS,
  PLACES,
  TURNS,
  assist,
  choosePad,
  command,
  completedJourney,
  course,
  createJourney,
  currentBeat,
  height,
  guidance,
  timeTo,
  locationAt,
  pads,
  promptFor,
  retry,
  speed,
  stepJourney,
  upcomingPad,
} from "../../apps/house/src/sector-sprint.ts";

const variants = ["city", "zombie"].flatMap((mode) =>
  ["classic", "switchback"].map((pattern) => [mode, pattern]),
);

function waitFor(state, condition, ms = 16) {
  for (let i = 0; i < 2500; i++) {
    if (condition(state)) return state;
    state = stepJourney(state, ms);
  }
  assert.fail("No progress while waiting for " + JSON.stringify(state));
}

function untilBeat(mode, pattern, at) {
  let state = createJourney(mode, pattern);
  while (currentBeat(state)?.at < at) state = assist(state);
  assert.equal(currentBeat(state).at, at);
  return state;
}

function steer(state, lane) {
  while (state.lane !== lane)
    state = command(state, state.lane < lane ? "right" : "left");
  return state;
}

// Use ordinary inputs, including shots fired in the same frame as steering.
// Never assign the position or grant a crossing.
function playBeat(s, ms = 16) {
  const b = currentBeat(s);
  const act = waitFor(s, (t) => (b.at - t.distance) / speed(t) <= 0.78, ms);
  let next = act;
  if (b.kind === "jump" || b.kind === "slide") next = command(act, b.kind);
  else if (b.kind === "turn")
    next = command(act, b.lane < 0 ? "left" : "right");
  else {
    next = steer(act, b.lane);
    if (b.kind === "zombie") {
      next = command(next, "fire");
      if (b.armor > 1) {
        next = waitFor(next, (t) => t.hits >= 1, ms);
        next = command(next, "fire");
      }
    }
  }
  return waitFor(next, (t) => t.index !== s.index || t.phase !== "running", ms);
}

test("the two routes share the city, bends and diamond gates, while Switchback changes the actions", () => {
  assert.deepEqual(
    PLACES.map((p) => p.name),
    [
      "Sector 8",
      "Sector 9",
      "Sector 10",
      "Sector 11",
      "Sector 17",
      "Capitol Complex",
      "Mohali",
      "Panchkula",
      "Sukhna Lake",
    ],
  );
  assert.equal(JOURNEY_BOUNDARY_MS, 600000);
  assert.equal(GATES.length, 5);
  assert.equal(GATES.at(-1).at, 1380);
  assert.deepEqual(
    TURNS.map((b) => b.lane),
    [-1, 1, -1, 1, -1, 1],
  );
  for (const pattern of ["classic", "switchback"]) {
    const day = course("city", pattern),
      night = course("zombie", pattern);
    assert.deepEqual(
      night.filter((b) => b.kind !== "zombie"),
      day,
    );
    assert.deepEqual(
      day.filter((b) => b.kind === "turn"),
      TURNS,
    );
    assert.deepEqual(
      day.filter((b) => b.kind === "diamond"),
      GATES,
    );
    assert.equal(night.filter((b) => b.kind === "zombie").length, 20);
    assert.ok(night.every((b, i) => !i || b.at > night[i - 1].at));
    assert.ok(
      PLACES.every((p) =>
        day.some((b) => locationAt(b.at) === p && b.kind !== "diamond"),
      ),
    );
  }
  for (const kind of ["dodge", "jump", "slide", "zombie"]) {
    const signature = (p) =>
      course("zombie", p)
        .filter((b) => b.kind === kind)
        .map((b) => [b.at, b.lane]);
    assert.notDeepEqual(signature("classic"), signature("switchback"));
  }
});

for (const [mode, pattern] of variants) {
  test(
    mode +
      " " +
      pattern +
      " plays from the first crossing to Sukhna at high and low refresh rates",
    () => {
      const times = [];
      for (const ms of [1000 / 120, 1000 / 60, 33, 65]) {
        let s = createJourney(mode, pattern);
        for (const b of course(mode, pattern)) {
          assert.equal(currentBeat(s), b);
          assert.equal(completedJourney(s), false);
          const walked = playBeat(s, ms);
          assert.notEqual(walked.phase, "retry", b.name + " at " + ms + "ms");
          assert.equal(
            walked.chapter,
            s.chapter + Number(b.kind === "diamond"),
          );
          assert.equal(walked.index, s.index + 1);
          s = walked;
        }
        assert.equal(completedJourney(s), true);
        assert.equal(s.distance, GATES.at(-1).at);
        assert.equal(assist(s), s);
        assert.equal(retry(s), s);
        assert.equal(command(s, "jump"), s);
        assert.equal(stepJourney(s, 100), s);
        times.push(s.time);
      }
      assert.ok(Math.max(...times) - Math.min(...times) < 1e-6);
    },
  );

  test(
    mode +
      " " +
      pattern +
      " never advances through an unattended obstacle; any miss can be replayed or assisted",
    () => {
      let s = createJourney(mode, pattern);
      for (const b of course(mode, pattern)) {
        let idle = s;
        if ((b.kind === "diamond" || b.kind === "dodge") && b.lane === s.lane)
          idle = steer(idle, b.lane === 0 ? 1 : 0);
        if (b.kind === "turn")
          idle = command(idle, b.lane === 1 ? "left" : "right");
        const miss = waitFor(idle, (t) => t.phase !== "running", 65);
        assert.equal(miss.phase, "retry", b.name);
        assert.equal(miss.index, s.index);
        assert.equal(miss.distance, b.at);
        assert.equal(miss.chapter, s.chapter);
        assert.equal(stepJourney(miss, 600_000), miss);
        assert.equal(command(miss, "jump"), miss);
        const again = retry(miss);
        assert.ok((b.at - again.distance) / speed(again) > 0.9, b.name);
        assert.ok(again.distance >= s.distance);
        assert.equal(currentBeat(again), b);
        assert.equal(again.chapter, s.chapter);
        assert.equal(again.time, miss.time);
        const played = playBeat(again, 65);
        s = assist(miss);
        assert.equal(played.index, s.index);
        assert.equal(played.chapter, s.chapter);
        assert.equal(played.phase, s.phase);
        assert.equal(s.distance, b.at);
      }
      assert.equal(completedJourney(s), true);
    },
  );

  test(
    mode +
      " " +
      pattern +
      " practice starts after the selected crossing and cannot become a Gallery completion",
    () => {
      for (const p of PLACES) {
        let s = createJourney(mode, pattern, p.at);
        assert.equal(s.practice, true);
        assert.equal(locationAt(s.distance), p);
        assert.ok(currentBeat(s).at > s.distance);
        assert.ok((currentBeat(s).at - s.distance) / speed(s) > 0.9);
        assert.equal(s.chapter, GATES.filter((b) => b.at <= p.at).length);
        assert.equal(
          s.index,
          course(mode, pattern).filter((b) => b.at <= p.at).length,
        );
        while (currentBeat(s)) s = assist(s);
        assert.equal(s.phase, "arrived");
        assert.equal(completedJourney(s), false);
      }
      assert.throws(() => createJourney(mode, pattern, 950), RangeError);
    },
  );
}

test("lane changes ease to a stop and can reverse without a position snap", () => {
  const start = command(createJourney(), "right");
  const middle = stepJourney(start, 60);
  assert.ok(middle.x > 0 && middle.x < 0.5);
  assert.ok(
    Math.abs(middle.x - stepJourney(stepJourney(start, 30), 30).x) < 1e-10,
  );
  const reversing = command(middle, "left");
  assert.equal(reversing.x, middle.x);
  assert.ok(stepJourney(reversing, 16).x < middle.x);
  assert.equal(stepJourney(stepJourney(reversing, 60), 60).x, 0);
  const edge = stepJourney(stepJourney(middle, 60), 40);
  assert.ok(edge.x > 0.96 && edge.x < 1);
  assert.equal(stepJourney(edge, 20).x, 1);
});

test("a diamond accelerates continuously, independent of frame splits", () => {
  const b = GATES[0];
  const approach = untilBeat("city", "classic", b.at);
  const gate = assist(approach);
  assert.equal(speed(gate), speed(approach));
  let fast = gate,
    slow = gate;
  for (let i = 0; i < 20; i++) {
    fast = stepJourney(stepJourney(fast, 20), 30);
    slow = stepJourney(slow, 50);
    assert.ok(Math.abs(fast.distance - slow.distance) < 1e-9);
    assert.ok(Math.abs(timeTo(gate, fast.distance) - (i + 1) * 0.05) < 1e-9);
  }
  assert.ok(speed(fast) > speed(gate));
});

test("the cue distinguishes preparation, take-off and a move that will clear the obstacle", () => {
  const cue = (s) => guidance(s, currentBeat(s));
  for (const [at, action] of [
    [80, "jump"],
    [245, "slide"],
  ]) {
    const early = untilBeat("city", "classic", at);
    assert.equal(cue(early).ready, false);
    const now = { ...early, distance: at - 6 };
    assert.equal(cue(now).ready, true);
    assert.equal(cue(now).action, action);
    assert.equal(cue(command(now, action)).action, undefined);
  }
  const jump = untilBeat("city", "classic", 80);
  const early = { ...jump, distance: 70 };
  assert.equal(cue(early).ready, false);
  assert.equal(cue({ ...early, boost: "spring" }).ready, true);
  const turn = untilBeat("city", "classic", 156);
  assert.equal(cue(turn).action, "left");
  assert.equal(cue(command(turn, "left")).text, "Turn set");
});

test("an early leap only prompts another jump when the input will register", () => {
  const before = untilBeat("city", "classic", 80);
  const rail = currentBeat(before);
  const early = command(
    { ...before, distance: 80 - 1.2 * speed(before) },
    "jump",
  );
  const midair = waitFor(early, (s) => timeTo(s, 80) < 0.7);
  assert.equal(guidance(midair, rail).ready, false);
  assert.equal(command(midair, "jump"), midair);
  const ready = waitFor(midair, (s) => guidance(s, rail).ready);
  const queued = command(ready, "jump");
  assert.equal(queued.jumpQueued, true);
  assert.equal(guidance(queued, rail).text, "Jump queued");
  assert.equal(
    waitFor(queued, (s) => s.index !== early.index || s.phase === "retry")
      .phase,
    "running",
  );
});

test("a delayed frame is capped and collision uses the instant of crossing", () => {
  const initial = createJourney();
  assert.equal(stepJourney(initial, -10), initial);
  assert.equal(stepJourney(initial, NaN), initial);
  assert.equal(stepJourney(initial, 120_000).distance, speed(initial) * 0.065);
  const s = untilBeat("city", "classic", 80);
  const start = { ...s, distance: 80 - speed(s) * 1.01 };
  let flying = command(start, "jump");
  for (let i = 0; i < 20; i++) flying = stepJourney(flying, 50);
  assert.ok(height(flying) > 0);
  const landed = stepJourney(flying, 65);
  assert.equal(landed.jump, 0);
  assert.equal(
    landed.index,
    s.index + 1,
    "the feet passed the rail before landing",
  );
  assert.equal(landed.phase, "running");
});

test("a jump only buffers near landing, and sliding cancels it", () => {
  const air = command(createJourney(), "jump");
  assert.equal(command(air, "jump"), air);
  const descending = waitFor(air, (s) => s.jump < 0.15);
  const queued = command(descending, "jump");
  assert.equal(queued.jump, descending.jump);
  assert.equal(queued.jumpQueued, true);
  const airborne = waitFor(queued, (s) => s.jump > 0.8);
  assert.equal(airborne.jumpQueued, false);
  const slide = command(queued, "slide");
  assert.equal(slide.jumpQueued, false);
  assert.equal(slide.jump, 0);
  assert.ok(slide.slide > 0);
});

test("firing takes the physical lane into account and turning away cancels a queued shot", () => {
  const s = untilBeat("zombie", "classic", 102);
  assert.equal(promptFor(s), "Aim left");
  assert.equal(command(s, "fire").hits, 0);
  const aimed = steer(s, -1);
  const armed = command(aimed, "fire");
  assert.equal(armed.hits, 0);
  assert.equal(armed.fireQueued, true);
  assert.equal(stepJourney(armed, 65).hits, 0);
  const cancelled = command(armed, "right");
  assert.equal(cancelled.fireQueued, false);
  assert.equal(waitFor(cancelled, (t) => t.phase === "retry", 65).hits, 0);
  const hit = waitFor(armed, (t) => t.hits === 1);
  assert.ok(Math.abs(hit.x + 1) < 0.19);
  assert.ok(hit.shotLength < 27);
  assert.equal(hit.fireQueued, false);
  assert.equal(promptFor(hit), "Path clear");
  const day = createJourney();
  assert.equal(command(day, "fire"), day);
});

test("armour requires distinct shots; a miss, retry and text handoff preserve the first hit", () => {
  const s = untilBeat("zombie", "classic", 646);
  assert.equal(promptFor(s), "Fire twice");
  const hit = command(s, "fire");
  assert.equal(hit.hits, 1);
  assert.equal(promptFor(hit), "Fire");
  assert.equal(hit.shotTarget, 646);
  assert.equal(guidance(hit, currentBeat(hit)).text, "Fire again");
  assert.equal(waitFor(hit, (s) => !s.shot).shotTarget, null);
  const second = command(hit, "fire");
  assert.equal(second.hits, 1);
  assert.equal(stepJourney(second, 50).hits, 1);
  const cleared = waitFor(second, (t) => t.hits === 2);
  assert.equal(promptFor(cleared), "Path clear");
  const miss = waitFor(hit, (t) => t.phase === "retry");
  const again = retry(miss);
  assert.equal(again.hits, 1);
  assert.equal(command(again, "fire").hits, 2);
  const handoff = assist(again);
  assert.equal(handoff.hits, 0);
  assert.equal(handoff.chapter, s.chapter);
  assert.equal(handoff.index, s.index + 1);
  assert.equal(handoff.time, again.time);
  assert.equal(handoff.fireQueued, false);
});

test("rapid paired taps during a cross-road move fire separately after alignment", () => {
  const start = untilBeat("zombie", "classic", 800);
  assert.equal(start.lane, 1);
  const linedUp = steer(start, -1);
  const both = command(command(linedUp, "fire"), "fire");
  assert.equal(both.hits, 0);
  const one = waitFor(both, (s) => s.hits === 1);
  assert.ok(one.x < -0.8);
  const two = waitFor(one, (s) => s.hits === 2);
  assert.ok(two.time - one.time >= 0.19);
  assert.equal(two.fireQueued, false);
  const unarmed = waitFor(command(both, "right"), (s) => s.phase === "retry");
  assert.equal(unarmed.hits, 0);
});

for (const [mode, pattern] of variants) {
  test(
    mode +
      " " +
      pattern +
      " can take or skip every optional detour with ordinary controls",
    () => {
      const route = pads(mode, pattern);
      const boosts = new Set(route.map((p) => p.boost));
      assert.deepEqual(
        boosts,
        new Set(
          mode === "zombie"
            ? ["spring", "guard", "pulse"]
            : ["spring", "guard"],
        ),
      );
      for (const take of [true, false]) {
        let s = createJourney(mode, pattern);
        let count = 0;
        for (const b of course(mode, pattern)) {
          const p = upcomingPad(s);
          if (p) {
            assert.equal(p, route[count++]);
            assert.notEqual(b.kind, "turn");
            assert.ok(TURNS.every((t) => p.at < t.at - 2 || p.at > t.at + 22));
            assert.ok((p.at - s.distance) / speed(s) >= 1 - 0.065);
            assert.ok((b.at - p.at) / speed(s) >= 1);
            const decision = choosePad(s, take);
            assert.equal(decision.distance, p.at);
            assert.equal(decision.time, s.time);
            assert.equal(decision.index, s.index);
            assert.equal(decision.chapter, s.chapter);
            assert.equal(decision.boost, take ? p.boost : s.boost);
            assert.equal(choosePad(decision, !take), decision);
            const lane = take ? p.lane : p.lane === 0 ? 1 : 0;
            s = waitFor(steer(s, lane), (t) => t.distance >= p.at, 65);
            assert.equal(s.lastPadAt, p.at);
            assert.equal(s.boost, decision.boost);
            assert.equal(upcomingPad(s), undefined);
          }
          s = playBeat(s, 65);
          assert.notEqual(s.phase, "retry", b.name);
          assert.equal(s.rescued, false);
        }
        assert.equal(count, route.length);
        assert.ok(completedJourney(s));
        assert.equal(upcomingPad(s), undefined);
      }
    },
  );
}

test("spring extends one jump, expires on launch and never refills during a retry", () => {
  const start = untilBeat("city", "switchback", 72);
  const charged = choosePad(start, true);
  const early = (s) =>
    command(
      waitFor(s, (t) => 72 - t.distance < 1.3 * speed(t)),
      "jump",
    );
  const boosted = early(charged);
  assert.ok(boosted.boostedJump);
  assert.equal(boosted.boost, null);
  assert.equal(command(boosted, "slide").boostedJump, false);
  const landed = waitFor(boosted, (t) => !t.jump);
  assert.equal(landed.index, start.index + 1);
  assert.equal(landed.boostedJump, false);
  assert.equal(command(landed, "jump").boostedJump, false);
  assert.equal(assist(charged).boost, null);
  const miss = waitFor(
    early(choosePad(start, false)),
    (s) => s.phase === "retry",
  );
  const again = retry(miss);
  assert.ok(again.distance < charged.distance);
  assert.equal(upcomingPad(again), undefined);
  assert.equal(
    waitFor(steer(again, charged.lane), (s) => s.distance >= charged.distance)
      .boost,
    null,
  );
});

test("guard saves one missed movement and never crosses a diamond or defeats a zombie", () => {
  const charged = choosePad(untilBeat("city", "classic", 245), true);
  assert.equal(assist(charged).boost, "guard");
  assert.equal(playBeat(charged).boost, "guard");
  const saved = waitFor(charged, (t) => t.index > charged.index);
  assert.equal(saved.rescued, true);
  assert.equal(saved.boost, null);
  assert.equal(playBeat(saved).rescued, false);
  const miss = waitFor(saved, (t) => t.phase === "retry");
  assert.equal(miss.rescued, false);
  for (const [mode, at] of [
    ["city", 200],
    ["zombie", 21],
  ]) {
    const target = { ...untilBeat(mode, "classic", at), boost: "guard" };
    const blocked = waitFor(target, (s) => s.phase !== "running");
    assert.equal(blocked.phase, "retry");
    assert.equal(blocked.index, target.index);
    assert.equal(blocked.boost, "guard");
  }
});

test("switching to text keeps a pulse picked up after clearing armour", () => {
  const start = untilBeat("zombie", "classic", 507);
  const shots = command(command(start, "fire"), "fire");
  const cleared = waitFor(shots, (s) => s.hits === 2);
  const pickup = waitFor(steer(cleared, 0), (s) => s.boost === "pulse");
  assert.equal(pickup.lastPadAt, 493);
  assert.equal(assist(pickup).boost, "pulse");
  assert.equal(waitFor(pickup, (s) => s.index > start.index).boost, "pulse");
});

test("pulse replaces guard, waits for physical alignment and breaks armour in one shot", () => {
  for (const [pattern, at] of [
    ["classic", 507],
    ["switchback", 501],
  ]) {
    const s = untilBeat("zombie", pattern, at);
    const charged = choosePad({ ...s, boost: "guard" }, true);
    assert.equal(charged.boost, "pulse");
    assert.equal(assist(charged).boost, null);
    const offTarget = command(charged, "fire");
    assert.equal(offTarget.hits, 0);
    assert.equal(offTarget.boost, "pulse");
    const aimed = steer(offTarget, currentBeat(s).lane);
    assert.equal(promptFor(aimed), "Fire");
    const queued = command(aimed, "fire");
    assert.equal(queued.boost, "pulse");
    assert.equal(queued.fireQueued, true);
    const hit = waitFor(queued, (t) => t.hits > 0);
    assert.equal(hit.hits, 2);
    assert.equal(hit.boost, null);
    assert.equal(hit.fireQueued, false);
    assert.equal(promptFor(hit), "Path clear");
    const gate = choosePad(untilBeat("zombie", pattern, 630), true);
    const next = playBeat(gate);
    assert.equal(next.boost, "pulse");
    assert.equal(currentBeat(next).armor, 2);
    assert.equal(playBeat(next).boost, null);
  }
});
