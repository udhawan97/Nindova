import { openRunner, runnerButton, selectedRunner } from "./runner-picker.js";
import { runners, type RunnerStyle } from "./runner-styles.js";
import { openAtlas } from "./tricity-atlas.js";
import {
  PLACES,
  RANGE,
  GATES,
  JOURNEY_BOUNDARY_MS,
  assist,
  choosePad,
  upcomingPad,
  command,
  currentBeat,
  createJourney,
  completedJourney,
  laneName,
  locationAt,
  guidance,
  retry,
  stepJourney,
  type Action,
  type JourneyState,
  type Mode,
  type Pattern,
} from "./sector-sprint.js";
import type { createWorld } from "./sector-sprint-world.js";
import type { ActiveGame } from "./house-state.js";
export type RouteChoice = "action" | "zombie" | "narrated" | "night-story";
export type SectorSprintRunnerSnapshot = JourneyState & {
  readonly mechanicsVersion: 4;
  readonly style: RunnerStyle;
  readonly narrated: boolean;
  readonly pad: ReturnType<typeof upcomingPad>;
  readonly beat: ReturnType<typeof currentBeat>;
  readonly elapsedMs: number;
  readonly paused: boolean;
};
export type SectorSprintTerminal = {
  readonly kind: "completed" | "boundary-closed" | "abandoned";
  readonly runId: string;
};
export type SectorSprintTone =
  | "pickup"
  | "shot"
  | "pluck"
  | "transform"
  | "impact"
  | "complication"
  | "release"
  | "lane-up"
  | "lane-down"
  | "tool"
  | "cadence"
  | "chime";
export type SectorSprintTableView = {
  readonly markup: string;
  readonly status: string;
  readonly focusSelector: string;
  readonly runner: SectorSprintRunnerSnapshot | null;
};
type TableOptions = {
  readonly reviewMode: boolean;
  readonly audio: {
    resumeFromGesture: () => void;
    suspend: () => void;
    close: () => void;
    tone: (
      tone: SectorSprintTone,
      act: number,
      complication?: string | null,
    ) => void;
  };
  readonly persist: (active: ActiveGame | null) => void;
  readonly renderShell: () => void;
  readonly celebrate: (message: string, chapter: number) => void;
  readonly terminal: (outcome: SectorSprintTerminal) => void;
  readonly focus: (
    selector: string,
    options?: { readonly reveal?: boolean },
  ) => void;
};
const food = {
  spring: {
    name: "Chole Bhature",
    effect: "Long jump",
    tip: "Stay airborne longer on your next jump.",
  },
  guard: {
    name: "Aloo Paratha",
    effect: "Guard",
    tip: "Recover from one missed jump, slide, dodge or turn.",
  },
  pulse: {
    name: "Golgappa",
    effect: "Charged shot",
    tip: "Clear the next armoured zombie in one shot.",
  },
};
const gem =
  '<svg aria-hidden="true" viewBox="0 0 56 46" fill="none" stroke="currentColor" stroke-width="3"><path d="M3 14 14 3h28l11 11-25 28zM3 14h50M14 3l14 39L42 3M18 14 28 3l10 11"/></svg>';
const selectors = () => `<div class="run-config">
<label>Course<select id="runCourse"><option value="classic">Classic</option><option value="switchback">Switchback</option></select></label>
<label>Route<select id="runStart"><option value="">Full Tricity run</option>${PLACES.map((p, i) => `<option value="${i}">Practice · ${p.name}</option>`).join("")}</select></label></div>`;
export function renderRunnerPrelude() {
  return `<section class="run-cover" aria-labelledby="runLogo">
 <div class="run-actions">${runnerButton()}<button type="button" data-atlas aria-haspopup="dialog"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg>Tricity map</button></div>
 <div class="run-intro">
 <div class="run-wordmark">${gem} Chandigarh</div>
 <h2 id="runLogo">Diamond<br><em>Run</em></h2>
 <p>Race the Gedi Route. Light the landmark diamonds from Sector 8 to Sukhna Lake.</p>
 ${selectors()}
 <div class="run-choices"><div>
 <button type="button" data-runner-route="action"><strong>City Run</strong><small>Sunset streets</small><b aria-hidden="true">↗</b></button>
 <button type="button" data-runner-route="narrated">Text route</button></div><div>
 <button type="button" data-runner-route="zombie"><strong>Zombie Run</strong><small>Night · Pulse gun</small><b aria-hidden="true">↗</b></button>
 <button type="button" data-runner-route="night-story">Zombie text route</button>
 </div></div>
 <p class="run-fine">Ten active minutes · Fictional distances · Practice stays out of the Gallery</p>
 </div>
 <div class="run-itinerary" aria-label="Itinerary">08 — 09 — 10 — 11 <i></i>Sector 17<i></i>Capitol<i></i>Mohali<i></i>Panchkula<i></i>Sukhna</div>
 </section>`;
}
function instruction(s: JourneyState) {
  const b = currentBeat(s);
  if (!b) return "Light the crown at Sukhna Lake";
  const lane = laneName(b.lane);
  switch (b.kind) {
    case "jump":
      return "Jump over the " + b.name.toLowerCase();
    case "slide":
      return "Slide under the " + b.name.toLowerCase();
    case "turn":
      return "Turn " + lane + " at the bend";
    case "zombie":
      return s.hits >= b.armor
        ? "Pass the cleared lane"
        : "Aim " +
            lane +
            " and fire" +
            (b.armor - s.hits === 2 && s.boost !== "pulse" ? " twice" : "");
    case "diamond":
      return "Take the " + lane + " lane to light the diamond";
    case "dodge":
      return "Run through the " + lane + " lane";
  }
}
const keyMap: Record<string, Action> = {
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowup: "jump",
  w: "jump",
  " ": "jump",
  arrowdown: "slide",
  s: "slide",
  f: "fire",
};
const moves = [
  ["left", "Left", "A"],
  ["right", "Right", "D"],
  ["fire", "Fire", "F"],
  ["jump", "Jump", "W"],
  ["slide", "Slide", "S"],
] as const;
const icons = {
  left: "M20 12H4m7-7-7 7 7 7",
  right: "M4 12h16m-7-7 7 7-7 7",
  fire: "M3 12h4m10 0h4M12 3v4m0 10v4M4.5 12a7.5 7.5 0 1 1 15 0 7.5 7.5 0 1 1-15 0M12 12h.1",
  jump: "M12 20V4m-7 7 7-7 7 7",
  slide: "M12 4v16m-7-7 7 7 7-7",
  check: "M4 12l5 5L20 6",
};
const icon = (name: keyof typeof icons) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;

const market = (mode: Mode) =>
  `<details><summary>Market power-ups</summary><p>Run through a dish to pick it up. It replaces your current power-up. Each works once.</p>${Object.entries(
    food,
  )
    .filter(([id]) => id !== "pulse" || mode === "zombie")
    .map(([, item]) => `<p><b>${item.name}</b> · ${item.tip}</p>`)
    .join("")}</details>`;
const notes = `<details><summary>Tricity route notes</summary><p><b>How Chandigarh got its name</b> · Chandi Mandir and the fort, or garh, beyond it gave the city its name. The temple also gave its name to Chandimandir Military Station.</p>${PLACES.map((p) => `<p><b>${p.name}</b> · ${p.fact}</p>`).join("")}<p>The course connects real places over fictional distances. The diamonds, obstacles and zombies are invented.</p></details>`;

export function createSectorSprintTable(options: TableOptions) {
  let state: JourneyState | null = null,
    session: ActiveGame | null = null,
    terminalOutcome: SectorSprintTerminal | null = null;
  let narrated = false,
    paused = false,
    interrupted = false,
    exitSuspended = false,
    elapsedMs = 0,
    clockStart: number | null = null;
  let generation = 0,
    frame = 0,
    lastFrame = 0,
    boundaryTimer = 0,
    loading = false;
  let world: ReturnType<typeof createWorld> | null = null;
  let heldFire: { id: number | "key"; index: number; start: number } | null =
    null;
  let firedOnHold = false;
  let drag: { id: number; x: number; y: number } | null = null;
  let statusMessage = "",
    fallback = "",
    practiceEnd = Infinity,
    practicePlace = "",
    welcome = false,
    done = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const isSuspended = () =>
    paused || interrupted || exitSuspended || document.hidden;
  const live = () =>
    session &&
    state &&
    !terminalOutcome &&
    !exitSuspended &&
    !interrupted &&
    !document.hidden;
  const focusSelector = () =>
    done
      ? "[data-finish]"
      : welcome
        ? "[data-read]"
        : narrated
          ? "[data-step]"
          : paused
            ? "[data-resume]"
            : state?.phase === "retry"
              ? "[data-retry]"
              : "#runnerCanvas";
  function settleClock() {
    if (clockStart !== null) {
      elapsedMs += Math.max(0, performance.now() - clockStart);
      clockStart = null;
    }
  }
  function startClock() {
    if (session && !terminalOutcome && !isSuspended() && clockStart === null)
      clockStart = performance.now();
  }
  const elapsed = () =>
    elapsedMs +
    (clockStart === null ? 0 : Math.max(0, performance.now() - clockStart));
  function stopLoop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    heldFire = null;
    drag = null;
  }
  function release() {
    generation++;
    loading = false;
    world?.dispose();
    world = null;
    stopLoop();
  }
  function emitTerminal(kind: SectorSprintTerminal["kind"]) {
    if (!session || terminalOutcome) return;
    settleClock();
    terminalOutcome = Object.freeze({ kind, runId: session.runId });
    release();
    clearInterval(boundaryTimer);
    options.audio.close();
    options.persist(null);
    options.terminal(terminalOutcome);
  }
  function enforceBoundary() {
    settleClock();
    if (elapsedMs >= JOURNEY_BOUNDARY_MS) {
      emitTerminal("boundary-closed");
      return false;
    }
    startClock();
    return true;
  }
  function sync() {
    if (!session || !state) return;
    session = {
      ...session,
      chapter: Math.min(4, state.chapter),
      storyBeat: narrated ? 0 : null,
      touched: true,
    };
    options.persist({ ...session });
  }
  function publish() {
    if (!session || terminalOutcome) return;
    sync();
    options.renderShell();
    options.focus(focusSelector());
  }
  function announce(text: string) {
    if (statusMessage === text) return;
    statusMessage = text;
    const node = document.querySelector("#gameStatus");
    if (node) node.textContent = text;
  }
  function configure(mode: Mode) {
    const value = document.querySelector<HTMLSelectElement>("#runStart")?.value;
    const place = value ? PLACES[Number(value)] : undefined;
    const pattern: Pattern =
      document.querySelector<HTMLSelectElement>("#runCourse")?.value ===
      "switchback"
        ? "switchback"
        : "classic";
    practiceEnd = place
      ? (PLACES[Number(value) + 1]?.at ?? GATES[4].at)
      : Infinity;
    practicePlace = place?.name ?? "";
    state = createJourney(mode, pattern, place?.at);
  }
  function start(route: RouteChoice, runId: string) {
    destroy();
    narrated =
      route === "narrated" || route === "night-story" || reduced.matches;
    welcome = reduced.matches && route === "narrated";
    configure(
      route === "zombie" || route === "night-story" ? "zombie" : "city",
    );
    session = {
      gameId: "sector-sprint",
      chapter: 0,
      runId,
      memoryCovered: false,
      pegs: [[], [], []],
      selectedPeg: null,
      resolving: false,
      storyBeat: narrated ? 0 : null,
      touched: false,
    };
    options.audio.resumeFromGesture();
    boundaryTimer = window.setInterval(enforceBoundary, 250);
    startClock();
    publish();
  }
  function destroy() {
    release();
    clearInterval(boundaryTimer);
    options.audio.close();
    session = null;
    state = null;
    terminalOutcome = null;
    paused = exitSuspended = interrupted = narrated = welcome = done = false;
    clockStart = null;
    elapsedMs = 0;
    statusMessage = fallback = "";
  }
  function switchToText(reason = "") {
    if (!session || !state || terminalOutcome || narrated) return;
    release();
    fallback = reason;
    narrated = true;
    if (
      state.practice &&
      state.phase !== "retry" &&
      (currentBeat(state)?.at ?? Infinity) > practiceEnd
    )
      done = true;
    publish();
  }
  function suspend(next: boolean, reason: "blur" | "exit" | "pause") {
    if (!session || terminalOutcome) return;
    settleClock();
    if (reason === "pause") paused = next;
    if (reason === "blur") interrupted = next;
    if (reason === "exit") exitSuspended = next;
    stopLoop();
    if (state) state = { ...state, jumpQueued: false, fireQueued: false };
    if (isSuspended()) options.audio.suspend();
    else startClock();
    if (reason === "pause" && narrated) publish();
    else if (!narrated) {
      overlay();
      mount();
      if (reason === "pause") options.focus(focusSelector());
    }
  }
  const tone = (sound: SectorSprintTone) =>
    options.audio.tone(sound, Math.min(4, state?.chapter ?? 0));
  function trigger(move: Action) {
    if (
      !state ||
      !world ||
      !live() ||
      paused ||
      narrated ||
      done ||
      state.phase !== "running" ||
      !enforceBoundary()
    )
      return;
    const before = state;
    state = command(state, move);
    if (state.lane !== before.lane) heldFire = null;
    if (before === state) return;
    options.audio.resumeFromGesture();
    if (state.shot > before.shot) tone("shot");
    else if (move !== "fire")
      tone(move === "slide" || move === "left" ? "lane-down" : "lane-up");
    hud();
  }
  function afterStep(previous: JourneyState) {
    if (!state) return;
    if (state.shot > previous.shot) tone("shot");
    if (
      !paused &&
      state.boost &&
      state.lastPadAt > previous.lastPadAt &&
      state.boost !== previous.boost
    )
      tone("transform");
    if (state.rescued && !previous.rescued) tone("tool");
    if (state.chapter !== previous.chapter) {
      sync();
      if (!paused) tone("pickup");
    }
    if (
      completedJourney(state) ||
      (state.practice &&
        state.phase !== "retry" &&
        (state.distance >= practiceEnd ||
          (narrated && (currentBeat(state)?.at ?? Infinity) > practiceEnd)))
    ) {
      done = true;
      stopLoop();
      if (narrated) publish();
      else {
        overlay();
        options.focus(focusSelector());
      }
    } else if (narrated) publish();
    else if (state.phase === "retry") {
      tone("impact");
      stopLoop();
      overlay();
      options.focus(focusSelector());
    } else if (state.index !== previous.index && previous.turned)
      tone("release");
  }
  function update(selector: string, value: string) {
    const el = document.querySelector(selector);
    if (el && el.textContent !== value) el.textContent = value;
  }
  function hud() {
    if (!state) return;
    const b = currentBeat(state),
      p = locationAt(state.distance);
    update("[data-district]", p.name);
    update("[data-street]", p.street);
    if (!b || done) return;
    const pad = upcomingPad(state);
    const offer = pad && pad.at <= practiceEnd ? pad : null;
    const id =
      offer?.boost ??
      (state.boostedJump
        ? "spring"
        : (state.boost ?? (state.rescued ? "guard" : null)));
    const foodLabel = id
      ? food[id].name +
        " · " +
        (offer
          ? food[id].effect + " · " + laneName(offer.lane)
          : state.rescued && !state.boost
            ? "Saved"
            : food[id].effect)
      : "";
    const badge = document.querySelector<HTMLElement>("[data-food]");
    if (badge && badge.textContent !== foodLabel) {
      badge.textContent = foodLabel;
      badge.dataset.food = id ?? "";
    }
    const clear = state.practice && b.at > practiceEnd;
    const cue = clear ? { text: "Run through" } : guidance(state, b);
    const name = clear
      ? "Clear stretch"
      : state.pulse > 0.6 && state.chapter && b.kind !== "zombie"
        ? GATES[state.chapter - 1].name + " lit"
        : b.name;
    const prompt =
      offer && cue.ready ? "Then " + cue.text.toLowerCase() : cue.text;
    const hint = document.querySelector<HTMLElement>("[data-cue]");
    const key = cue.action ?? "check";
    const status = !cue.action ? "set" : cue.ready && !offer ? "go" : "ahead";
    if (hint && (hint.dataset.cue !== key || hint.dataset.status !== status)) {
      hint.dataset.cue = key;
      hint.dataset.status = status;
      hint.querySelector("b")!.innerHTML = icon(key);
      const previous = document.querySelector("[data-suggested]");
      previous?.removeAttribute("data-suggested");
      if (status === "go")
        document
          .querySelector(`[data-move="${key}"]`)
          ?.setAttribute("data-suggested", "");
    }
    update("[data-ahead]", name);
    update("[data-prompt]", prompt);
    announce(
      p.name +
        ". " +
        name +
        ". " +
        prompt +
        (foodLabel ? ". " + foodLabel : ""),
    );
  }
  function tick(t: number) {
    frame = 0;
    if (
      !world ||
      !state ||
      isSuspended() ||
      narrated ||
      done ||
      state.phase !== "running" ||
      !enforceBoundary()
    )
      return;
    const dt = lastFrame ? t - lastFrame : 16;
    lastFrame = t;
    const prev = state;
    // A held trigger only follows up on this target. Release, pause or a
    // different crossing always ends it, even during recoil.
    if (heldFire && state.time - heldFire.start >= 0.15) {
      const b = currentBeat(state);
      if (
        state.index !== heldFire.index ||
        !b ||
        state.lane !== b.lane ||
        state.hits >= b.armor
      )
        heldFire = null;
      else if (!state.shot && !state.fireQueued) {
        firedOnHold = heldFire.id !== "key";
        state = command(state, "fire");
      }
    }
    state = stepJourney(state, dt);
    if (state.distance > practiceEnd)
      state = { ...state, distance: practiceEnd };
    // A short call-and-response motif follows footfalls, never wall time.
    const beat = Math.floor(state.distance / 2.1);
    if (
      beat !== Math.floor(prev.distance / 2.1) &&
      state.phase === "running" &&
      !state.jump &&
      !state.slide
    ) {
      if (beat % 4 === 0) tone("cadence");
      else if (beat % 8 === 3 || beat % 8 === 5)
        options.audio.tone("pluck", Math.min(4, state.chapter), state.mode);
    }
    const finish = state.phase === "arrived" && !reduced.matches;
    world.draw(state, dt, finish ? 0 : 1);
    afterStep(prev);
    // The finish button is live throughout this short, purely visual move.
    if (finish && done) {
      let previous = t;
      const settle = (now: number) => {
        frame = 0;
        if (!world || !state || !done || isSuspended()) return;
        const progress = Math.min(1, (now - t) / 640);
        world.draw(
          { ...state, time: state.time + 0.64 * progress },
          now - previous,
          progress,
        );
        previous = now;
        if (progress < 1) frame = requestAnimationFrame(settle);
      };
      frame = requestAnimationFrame(settle);
    }
    if (done || state.phase !== "running") return;
    hud();
    frame = requestAnimationFrame(tick);
  }
  function mount() {
    if (!session || !state || terminalOutcome || narrated) return;
    const canvas = document.querySelector<HTMLCanvasElement>("#runnerCanvas");
    if (!canvas) return;
    if (world) {
      world.draw(state, 0);
      hud();
      if (!frame && !isSuspended() && !done && state.phase === "running")
        frame = requestAnimationFrame(tick);
      return;
    }
    if (loading) return;
    loading = true;
    const token = ++generation;
    const failed = () => {
      if (token === generation)
        switchToText(
          "3D is unavailable. Continue here with the same route and progress.",
        );
    };
    canvas.addEventListener("webglcontextlost", failed, { once: true });
    void import("./sector-sprint-world.js")
      .then(({ createWorld }) => {
        if (token !== generation || !state || !canvas.isConnected) return;
        world = createWorld(canvas, state.mode, state.pattern, selectedRunner);
        loading = false;
        canvas.dataset.art = "webgl";
        mount();
      })
      .catch(failed);
  }
  function overlay() {
    const slot = document.querySelector<HTMLElement>("[data-overlay]");
    if (!slot || !state) return;
    slot.innerHTML = panel(state);
    const controls = document.querySelector<HTMLElement>(".run-pad");
    if (controls) controls.inert = Boolean(slot.innerHTML);
  }
  function panel(s: JourneyState) {
    const runner = runners[selectedRunner.person];
    if (done)
      return `<section class="run-card"><span class="run-tag">${s.practice ? "Practice complete" : "Sukhna Lake"}</span><h2>${s.practice ? practicePlace : "The crown is lit."}</h2><p>${s.practice ? "This stretch stays out of your Gallery." : runner.finish}</p><button data-finish>${s.practice ? "Leave practice" : "Finish run"}</button></section>`;
    if (paused)
      return `<section class="run-card"><span class="run-tag">${runner.name} · ${s.pattern} · ${s.mode === "city" ? "City Run" : "Zombie Run"}</span><h2>Paused</h2>
   <button data-resume>Resume</button><button data-runner-story>Read route</button><button data-history-back="category">Exit</button>
   <p>Swipe or use arrows / WASD. Move sideways to change lanes. At a bend, steer once toward the indicated turn. Jump with ↑ or Space and slide with ↓ when the button turns gold. A tick confirms your move. Stay in the diamond’s lane to light it.</p>
   ${s.mode === "zombie" ? "<p>Line up with the zombie. Tap the road or press F to fire. For armoured zombies, fire twice or hold F or Fire.</p>" : ""}${market(s.mode)}${notes}</section>`;
    if (s.phase === "retry")
      return `<section class="run-card"><span class="run-tag">${currentBeat(s)?.name}</span><h2>${instruction(s)}</h2><p>Start just before this spot or use Assist for this move.</p><button data-retry>Try again</button><button data-assist>Assist</button><button data-runner-story>Text route</button></section>`;
    return "";
  }
  function textRoute(s: JourneyState) {
    if (welcome)
      return `<section class="runner-story"><span class="run-tag">Chandigarh · Text route</span><h2>Diamond Run</h2><p>Guide <span data-name>${runners[selectedRunner.person].name}</span> from the Gedi Route to Sukhna Lake. Choose each action without timing a move. Pause to read at your own pace.</p>${selectors()}${runnerButton()}<button data-atlas aria-haspopup="dialog">Tricity map</button><button data-read="city">City Run</button><button data-read="zombie">Zombie Run · Pulse gun</button><p>Ten active minutes · Fictional distances</p>${notes}</section>`;
    const b = currentBeat(s);
    const p = locationAt(b ? b.at - 0.001 : s.distance);
    const offer = upcomingPad(s);
    const action =
      b && b.kind === "diamond"
        ? "Light the " + b.name + " · " + laneName(b.lane)
        : instruction(s);
    if (done) return `<section class="runner-story">${panel(s)}</section>`;
    return `<section class="runner-story"><span class="run-tag">${s.mode === "zombie" ? "Zombie Run" : "City Run"} · ${s.pattern} · ${runners[selectedRunner.person].name} · ${p.street}</span><h2>${p.name}</h2>
   ${fallback ? `<p role="status">${fallback}</p>` : ""}
   <p>${p.fact}</p><hr><h3>${b?.name}</h3>
   <p>${b?.kind === "zombie" ? (s.hits >= b.armor ? "The lane is clear." : (b.armor === 2 ? "An " : "A ") + b.name.toLowerCase() + " blocks the " + laneName(b.lane) + " lane.") : b?.kind === "turn" ? "The road bends " + laneName(b.lane) + "." : "Follow the route through this crossing."}</p>
   ${s.boost ? `<p class="run-active-food">${food[s.boost].name} · ${food[s.boost].effect} ready</p>` : ""}
   <button data-step>${action}</button>${offer && offer.at <= practiceEnd ? `<button data-take>${s.boost ? "Swap for" : "Take"} ${food[offer.boost].name} · ${laneName(offer.lane)}<small>${food[offer.boost].tip}</small></button>` : ""}<button data-runner-pause aria-pressed="${paused}">${paused ? "Resume" : "Pause"}</button>
   <p class="run-fine">No timed moves. ${paused ? "Reading stays available while paused." : "Pause to hold the ten-minute boundary."}</p>${market(s.mode)}${notes}</section>`;
  }
  function render() {
    if (!state || terminalOutcome) return "";
    if (narrated) return textRoute(state);
    const zombie = state.mode === "zombie";
    return `<section class="run-stage ${zombie ? "after-dark" : ""}">
   <canvas id="runnerCanvas" tabindex="0" aria-label="Chandigarh. Use arrows or WASD to steer, jump and slide. P pauses.${zombie ? " Fire with F. Hold for two shots." : ""}"></canvas>
   <header><div><span data-street>${zombie ? "Zombie Run" : "City Run"}</span><strong data-district>Chandigarh</strong></div>
   <button data-runner-pause aria-label="Pause and help" aria-pressed="${paused}">Ⅱ</button></header>
   <div data-food></div><div data-cue><b aria-hidden="true">${gem}</b><div><span data-ahead>Diamond Run</span><strong data-prompt>Opening city…</strong></div></div>
   <div class="run-pad">${moves
     .filter(([id]) => id !== "fire" || zombie)
     .map(
       ([id, title, key]) =>
         `<button type="button" data-move="${id}" aria-label="${title}"><b aria-hidden="true">${icon(id)}</b><span>${title}</span><kbd>${key}</kbd></button>`,
     )
     .join("")}</div>
   <div data-overlay>${panel(state)}</div></section>`;
  }
  document.addEventListener("click", (e) => {
    const picker = (e.target as Element).closest<HTMLButtonElement>(
      "[data-dress]",
    );
    if (picker && (!state || welcome)) {
      openRunner(picker);
      return;
    }
    const cover = (e.target as Element)
      .closest("[data-atlas]")
      ?.closest(".run-cover,.runner-story");
    if (cover && (!state || welcome)) {
      openAtlas(cover);
      return;
    }
    if (!state || !live()) return;
    const t = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!t || !t.closest(".game-chamber-sector-sprint") || !enforceBoundary())
      return;
    if (t.hasAttribute("data-finish") && done) {
      emitTerminal(completedJourney(state) ? "completed" : "abandoned");
      return;
    }
    if (t.dataset.read && welcome) {
      configure(t.dataset.read as Mode);
      welcome = false;
      publish();
      return;
    }
    if (t.matches("[data-runner-pause],[data-resume]") && !done) {
      suspend(!paused, "pause");
      if (!paused) options.audio.resumeFromGesture();
      return;
    }
    if (t.matches("[data-runner-story]")) {
      switchToText();
      return;
    }
    if (done || (paused && !narrated)) return;
    if (narrated && t.matches("[data-take]")) {
      const before = state;
      state = choosePad(state, true);
      if (state !== before && !paused) tone("transform");
      publish();
    } else if (t.matches("[data-step],[data-assist]")) {
      const before = state;
      state = assist(narrated ? choosePad(state, false) : state);
      if (!narrated) world?.draw(state, 0);
      if (!paused && currentBeat(before)?.kind === "zombie") tone("shot");
      afterStep(before);
      if (!narrated && !done) {
        overlay();
        mount();
        options.focus(focusSelector());
      }
    } else if (t.matches("[data-retry]")) {
      state = retry(state);
      overlay();
      mount();
      options.focus(focusSelector());
    } else if (t.dataset.move) {
      if (t.dataset.move !== "fire" || !e.detail || !firedOnHold)
        trigger(t.dataset.move as Action);
      if (e.detail)
        document
          .querySelector<HTMLElement>("#runnerCanvas")
          ?.focus({ preventScroll: true });
    }
  });
  function hold(id: number | "key") {
    const b = state && currentBeat(state);
    if (
      state &&
      b?.kind === "zombie" &&
      b.armor === 2 &&
      b.lane === state.lane &&
      state.hits < b.armor &&
      b.at - state.distance <= RANGE
    )
      heldFire = { id, index: state.index, start: state.time };
  }
  document.addEventListener("keydown", (e) => {
    if (
      !live() ||
      narrated ||
      done ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      (e.target as Element).closest("dialog,summary,input,select")
    )
      return;
    const k = e.key.toLowerCase();
    if (k === "p" || k === "escape") {
      if (!e.repeat) suspend(!paused, "pause");
      return;
    }
    const a = keyMap[k];
    if (
      !a ||
      paused ||
      state?.phase !== "running" ||
      (k === " " && (e.target as Element).closest("button"))
    )
      return;
    e.preventDefault();
    if (!e.repeat) {
      trigger(a);
      if (a === "fire") hold("key");
    }
  });
  document.addEventListener("keyup", (e) => {
    if (e.key.toLowerCase() === "f" && heldFire?.id === "key") heldFire = null;
  });
  document.addEventListener("pointerdown", (e) => {
    if (
      (e.target as Element).closest('[data-move="fire"]') &&
      live() &&
      !paused &&
      e.button === 0
    ) {
      firedOnHold = false;
      hold(e.pointerId);
      return;
    }
    if (
      (e.target as Element).id !== "runnerCanvas" ||
      !live() ||
      paused ||
      !e.isPrimary
    )
      return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    (e.target as Element).setPointerCapture(e.pointerId);
  });
  document.addEventListener("pointerup", (e) => {
    if (heldFire?.id === e.pointerId) heldFire = null;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) {
      trigger("fire");
      return;
    }
    trigger(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "slide"
          : "jump",
    );
  });
  for (const event of ["pointercancel", "lostpointercapture"] as const)
    document.addEventListener(event, (e) => {
      if (heldFire?.id === e.pointerId) heldFire = null;
      if (drag?.id === e.pointerId) drag = null;
    });
  document.addEventListener("visibilitychange", () =>
    suspend(document.hidden || !document.hasFocus(), "blur"),
  );
  window.addEventListener("blur", () => suspend(true, "blur"));
  window.addEventListener("focus", () => suspend(false, "blur"));
  window.addEventListener("resize", () => {
    if (state && world) world.draw(state, 0);
  });
  reduced.addEventListener("change", (e) => {
    if (e.matches) switchToText();
  });
  return Object.freeze({
    start,
    view(): SectorSprintTableView {
      return {
        markup: render(),
        status: statusMessage,
        focusSelector: focusSelector(),
        runner:
          state && !terminalOutcome
            ? {
                ...structuredClone(state),
                pad: structuredClone(upcomingPad(state)),
                beat: structuredClone(currentBeat(state)),
                mechanicsVersion: 4,
                style: { ...selectedRunner },
                elapsedMs: elapsed(),
                paused: isSuspended(),
                narrated,
              }
            : null,
      };
    },
    afterRender: mount,
    setExitSuspended(next: boolean, fromGesture = false) {
      suspend(next, "exit");
      if (!next && fromGesture) options.audio.resumeFromGesture();
    },
    close: destroy,
  });
}
