// Distances are authored course units, independent of frame rate and real geography.
export const JOURNEY_BOUNDARY_MS = 600_000;
export const LANE_WIDTH = 2.35;
export type Lane = -1 | 0 | 1;
export type Mode = "city" | "zombie";
export type Pattern = "classic" | "switchback";
export type Boost = "spring" | "guard" | "pulse";
export type Pad = { at: number; lane: Lane; boost: Boost };
export type Action = "left" | "right" | "jump" | "slide" | "fire";
export type Beat = {
  at: number;
  kind: "dodge" | "jump" | "slide" | "turn" | "diamond" | "zombie";
  lane: Lane;
  name: string;
  armor: number;
};

export const PLACES = [
  {
    name: "Sector 8",
    street: "Gedi Route · Café row",
    at: 0,
    fact: "The streets through Sectors 8, 9, 10 and 11 are locally known as the Gedi or Azaadi Route.",
  },
  {
    name: "Sector 9",
    street: "Gedi Route · Small chowk",
    at: 90,
    fact: "A chowk is a crossing. The small roundabout near Sectors 9 and 10 is a landmark on this route.",
  },
  {
    name: "Sector 10",
    street: "Azaadi Route · Arts district",
    at: 200,
    fact: "Sector 10 brings the Government Museum and Art Gallery close to the green belt of Leisure Valley.",
  },
  {
    name: "Sector 11",
    street: "Azaadi Route · College market",
    at: 305,
    fact: "College streets and the Sector 11 market are part of the northern circuit.",
  },
  {
    name: "Sector 17",
    street: "Pedestrian plaza · Neelam",
    at: 410,
    fact: "Look for the fountain in front of Neelam Cinema. The plaza opens between shaded ranks of shops.",
  },
  {
    name: "Capitol Complex",
    street: "Sector 1 · Open Hand",
    at: 630,
    fact: "Le Corbusier’s Capitol buildings face the Shivaliks. Concrete sun breakers shade the façades. The Open Hand stands for giving and receiving.",
  },
  {
    name: "Mohali",
    street: "Punjab · Stadium circuit",
    at: 855,
    fact: "Mohali’s I. S. Bindra Stadium is a Punjab Cricket Association ground. Our sprint runs past the practice nets.",
  },
  {
    name: "Panchkula",
    street: "Pinjore · Yadavindra Garden",
    at: 1005,
    fact: "In Panchkula district, Pinjore is home to the Mughal-style Yadavindra Garden. Here the route dips between garden beds.",
  },
  {
    name: "Sukhna Lake",
    street: "Promenade · Shivalik foothills",
    at: 1155,
    fact: "Sukhna is a rain-fed lake at the foot of the Shivaliks. The boats sit beyond a long embankment.",
  },
] as const;

export function locationAt(distance: number) {
  return PLACES.findLast((p) => p.at <= distance) ?? PLACES[0];
}

const beat = (
  at: number,
  kind: Beat["kind"],
  lane: Lane,
  name: string,
  armor = 0,
): Beat => ({ at, kind, lane, name, armor });
const diamond = (at: number, lane: Lane, name: string) =>
  beat(at, "diamond", lane, name);
export const GATES = [
  diamond(200, -1, "Chowk diamond"),
  diamond(410, 1, "Market diamond"),
  diamond(630, 0, "Fountain diamond"),
  diamond(855, -1, "Open Hand diamond"),
  diamond(1380, 0, "Sukhna crown"),
];
const street: Beat[] = [
  beat(42, "dodge", 1, "Flower carts"),
  beat(80, "jump", 0, "Striped rail"),
  beat(116, "dodge", 0, "Rickshaws"),
  beat(156, "turn", -1, "Chowk exit"),
  GATES[0],
  beat(245, "slide", 0, "Gallery banner"),
  beat(278, "dodge", -1, "Book stalls"),
  beat(329, "jump", 0, "Market rail"),
  beat(361, "turn", 1, "College corner"),
  GATES[1],
  beat(452, "dodge", 1, "Planters"),
  beat(480, "jump", 0, "Fountain jets"),
  beat(532, "dodge", -1, "Planters"),
  beat(572, "slide", 0, "Neelam marquee"),
  beat(601, "jump", 0, "Fountain jets"),
  GATES[2],
  beat(662, "slide", 0, "Sun screen"),
  beat(694, "jump", 0, "Reflecting pool"),
  beat(745, "turn", -1, "Assembly bend"),
  beat(780, "dodge", 1, "Concrete fins"),
  beat(821, "slide", 0, "Sun screen"),
  GATES[3],
  beat(897, "jump", 0, "Stadium rope"),
  beat(922, "slide", 0, "Sight screen"),
  beat(941, "dodge", 1, "Practice nets"),
  beat(960, "turn", 1, "Stadium bend"),
  beat(1023, "dodge", -1, "Garden beds"),
  beat(1048, "jump", 0, "Terrace jets"),
  beat(1100, "turn", -1, "Garden bend"),
  beat(1128, "slide", 0, "Garden arch"),
  beat(1195, "dodge", 0, "Benches"),
  beat(1227, "turn", 1, "Lakeside bend"),
  beat(1264, "slide", 0, "Boat canopy"),
  beat(1308, "dodge", -1, "Benches"),
  beat(1338, "jump", 0, "Mooring ropes"),
  GATES[4],
];
export const TURNS = street.filter((b) => b.kind === "turn");

// Switchback keeps every gate and bend on the same street. The canopy and
// hurdles move independently, and the plaza gets a close pair of water jets.
const switchback: Beat[] = [
  beat(36, "dodge", -1, "Flower carts"),
  beat(72, "jump", 0, "Striped rail"),
  beat(119, "dodge", 1, "Rickshaws"),
  TURNS[0],
  GATES[0],
  beat(242, "jump", 0, "Market rail"),
  beat(275, "dodge", 1, "Book stalls"),
  beat(322, "slide", 0, "Gallery banner"),
  TURNS[1],
  GATES[1],
  beat(454, "dodge", -1, "Planters"),
  beat(477, "jump", 0, "Fountain jets"),
  beat(532, "dodge", 1, "Planters"),
  beat(572, "slide", 0, "Neelam marquee"),
  beat(586, "jump", 0, "Fountain jets"),
  beat(601, "jump", 0, "Fountain jets"),
  GATES[2],
  beat(666, "jump", 0, "Reflecting pool"),
  beat(692, "slide", 0, "Sun screen"),
  TURNS[2],
  beat(773, "dodge", 0, "Concrete fins"),
  beat(825, "jump", 0, "Reflecting pool"),
  GATES[3],
  beat(896, "slide", 0, "Sight screen"),
  beat(920, "dodge", 0, "Practice nets"),
  beat(940, "jump", 0, "Stadium rope"),
  TURNS[3],
  beat(1019, "jump", 0, "Terrace jets"),
  beat(1044, "dodge", 1, "Garden beds"),
  TURNS[4],
  beat(1124, "slide", 0, "Garden arch"),
  beat(1196, "dodge", -1, "Benches"),
  TURNS[5],
  beat(1265, "jump", 0, "Mooring ropes"),
  beat(1306, "dodge", 1, "Benches"),
  beat(1335, "slide", 0, "Boat canopy"),
  GATES[4],
];

function afterDark(day: Beat[], targets: [number, Lane][]) {
  const zombies = targets.map(([at, lane], i) => {
    const armored = i > 4 && i % 2 === 1;
    return beat(
      at,
      "zombie",
      lane,
      armored ? "Armoured zombie" : "Zombie",
      armored ? 2 : 1,
    );
  });
  return [...day, ...zombies].sort((a, b) => a.at - b.at);
}
const night = afterDark(street, [
  [21, 0],
  [102, -1],
  [178, 1],
  [222, -1],
  [301, 0],
  [385, 1],
  [432, 0],
  [507, 1],
  [551, -1],
  [646, 0],
  [719, 1],
  [800, -1],
  [876, -1],
  [983, 1],
  [1070, 0],
  [1151, -1],
  [1175, 0],
  [1247, 1],
  [1286, -1],
  [1359, 0],
]);
const alternateNight = afterDark(switchback, [
  [19, 1],
  [102, 1],
  [179, -1],
  [221, 0],
  [296, -1],
  [386, 0],
  [431, 1],
  [501, 0],
  [552, 1],
  [649, -1],
  [718, 0],
  [800, 1],
  [875, 1],
  [985, -1],
  [1070, 1],
  [1147, 0],
  [1173, 1],
  [1248, 0],
  [1285, 1],
  [1358, -1],
]);
export function course(mode: Mode, pattern: Pattern = "classic") {
  if (pattern === "switchback")
    return mode === "city" ? switchback : alternateNight;
  return mode === "city" ? street : night;
}

// Pads sit on straightaways, outside the compulsory beat list. A pad is
// always optional, and the next required action stays reachable from it.
const pad = (at: number, lane: Lane, boost: Boost): Pad => ({
  at,
  lane,
  boost,
});
const shortcuts: Record<Mode, Record<Pattern, Pad[]>> = {
  city: {
    classic: [
      pad(60, -1, "spring"),
      pad(220, 1, "guard"),
      pad(503, 0, "guard"),
      pad(678, -1, "spring"),
      pad(875, 1, "spring"),
      pad(1175, 1, "guard"),
      pad(1323, 1, "spring"),
    ],
    switchback: [
      pad(54, 1, "spring"),
      pad(258, 0, "guard"),
      pad(504, 0, "guard"),
      pad(648, -1, "spring"),
      pad(875, 1, "guard"),
      pad(1175, 0, "guard"),
      pad(1250, 1, "spring"),
    ],
  },
  zombie: {
    classic: [
      pad(60, -1, "spring"),
      pad(260, 1, "guard"),
      pad(493, 0, "pulse"),
      pad(615, 1, "pulse"),
      pad(1323, 1, "guard"),
    ],
    switchback: [
      pad(54, 1, "spring"),
      pad(258, -1, "guard"),
      pad(489, 1, "pulse"),
      pad(615, -1, "pulse"),
      pad(1321, -1, "guard"),
    ],
  },
};
export function pads(mode: Mode, pattern: Pattern): Pad[] {
  return shortcuts[mode][pattern];
}

export interface JourneyState {
  mode: Mode;
  pattern: Pattern;
  practice: boolean;
  distance: number;
  index: number;
  chapter: number;
  lane: Lane;
  x: number;
  jump: number;
  jumpQueued: boolean;
  slide: number;
  shot: number;
  shotLength: number;
  fireQueued: boolean | "pair";
  hits: number;
  turned: boolean;
  phase: "running" | "retry" | "arrived";
  pulse: number;
  time: number;
  boost: Boost | null;
  boostedJump: boolean;
  rescued: boolean;
  lastPadAt: number;
}

// Explicit startAt, including Sector 8 at zero, always denotes practice.
export function createJourney(
  mode: Mode = "city",
  pattern: Pattern = "classic",
  startAt?: number,
): JourneyState {
  const distance = startAt ?? 0;
  if (!PLACES.some((p) => p.at === distance))
    throw new RangeError("Choose a place on the route");
  return {
    mode,
    pattern,
    practice: startAt !== undefined,
    distance,
    index: course(mode, pattern).findIndex((b) => b.at > distance),
    chapter: GATES.filter((b) => b.at <= distance).length,
    lane: 0,
    x: 0,
    jump: 0,
    jumpQueued: false,
    slide: 0,
    shot: 0,
    shotLength: 0,
    fireQueued: false,
    hits: 0,
    turned: false,
    phase: "running",
    pulse: 0,
    time: 0,
    boost: null,
    boostedJump: false,
    rescued: false,
    lastPadAt: distance,
  };
}
export const currentBeat = (s: JourneyState): Beat | undefined =>
  course(s.mode, s.pattern)[s.index];
export function upcomingPad(s: JourneyState): Pad | undefined {
  const b = currentBeat(s);
  if (!b || s.phase !== "running") return;
  const after = Math.max(s.distance, s.lastPadAt);
  return pads(s.mode, s.pattern).find((p) => p.at > after && p.at < b.at);
}

function resolvePad(s: JourneyState, p: Pad, take: boolean): JourneyState {
  return { ...s, lastPadAt: p.at, boost: take ? p.boost : s.boost };
}

export function choosePad(s: JourneyState, take: boolean): JourneyState {
  const p = upcomingPad(s);
  if (!p) return s;
  const lane = take ? p.lane : s.lane;
  return resolvePad({ ...s, distance: p.at, lane, x: lane }, p, take);
}
export const laneName = (n: Lane) =>
  n < 0 ? "left" : n > 0 ? "right" : "centre";
export const speed = (s: JourneyState) => 9.5 + Math.min(s.chapter, 4) * 1.05;
export const height = (s: JourneyState) => 1.82 * 4 * s.jump * (1 - s.jump);
export const completedJourney = (s: JourneyState) =>
  !s.practice &&
  s.phase === "arrived" &&
  s.index === course(s.mode, s.pattern).length &&
  s.chapter === GATES.length;

export function promptFor(s: JourneyState) {
  const b = currentBeat(s);
  if (!b) return "The lake is lit";
  switch (b.kind) {
    case "turn":
      return s.turned ? "Turn set" : "Turn " + laneName(b.lane);
    case "diamond":
      return (b.lane === s.lane ? "Hold " : "Take ") + laneName(b.lane);
    case "dodge":
      return (b.lane === s.lane ? "Stay " : "Move ") + laneName(b.lane);
    case "jump":
      return "Jump";
    case "slide":
      return "Slide";
    case "zombie":
      return s.hits >= b.armor
        ? "Path clear"
        : s.lane !== b.lane
          ? "Aim " + laneName(b.lane)
          : b.armor - s.hits === 2 && s.boost !== "pulse"
            ? "Fire twice"
            : "Fire";
  }
}

const FLIGHT = 1.02,
  SPRING_FLIGHT = 1.54,
  SLIDE = 0.98,
  RECOIL = 0.19,
  RANGE = 27;
function launch(s: JourneyState, elapsed = 0): JourneyState {
  const boostedJump = s.boost === "spring";
  return {
    ...s,
    boostedJump,
    boost: boostedJump ? null : s.boost,
    jump: 1 - elapsed / (boostedJump ? SPRING_FLIGHT : FLIGHT),
    jumpQueued: false,
    slide: 0,
  };
}
const flightTime = (s: JourneyState) =>
  s.boostedJump ? SPRING_FLIGHT : FLIGHT;
function fire(s: JourneyState, b: Beat): JourneyState {
  const gap = b.at - s.distance;
  const target =
    b.kind === "zombie" &&
    s.lane === b.lane &&
    s.hits < b.armor &&
    gap <= RANGE;
  // A simultaneous swipe and shot waits for the gun to line up. It never
  // hits across lanes or leaks into the following encounter.
  if (target && (s.shot > 0 || Math.abs(s.x - b.lane) > 0.18))
    return s.fireQueued ? s : { ...s, fireQueued: true };
  if (s.shot > 0) return s;
  const pulse = target && b.armor === 2 && s.boost === "pulse";
  return {
    ...s,
    fireQueued: !pulse && s.fireQueued === "pair",
    shot: RECOIL,
    shotLength: target ? gap : RANGE,
    hits: pulse ? b.armor : s.hits + Number(target),
    boost: pulse ? null : s.boost,
  };
}

export function command(s: JourneyState, action: Action): JourneyState {
  const b = currentBeat(s);
  if (!b || s.phase !== "running") return s;
  if (action === "jump") {
    if (!s.jump) return launch(s);
    // Allow a second leap just before landing, without an in-air reset.
    return s.jump * flightTime(s) <= 0.18 ? { ...s, jumpQueued: true } : s;
  }
  if (action === "slide")
    return {
      ...s,
      jump: 0,
      boostedJump: false,
      jumpQueued: false,
      slide: SLIDE,
    };
  if (action === "fire") {
    if (s.mode !== "zombie") return s;
    // Two quick taps during a two-lane move still produce two separate pulses.
    if (s.fireQueued === true && b.armor - s.hits === 2)
      return { ...s, fireQueued: "pair" };
    return fire(s, b);
  }
  const dir = action === "left" ? -1 : 1;
  if (b.kind === "turn") return { ...s, turned: dir === b.lane };
  const lane = Math.max(-1, Math.min(1, s.lane + dir)) as Lane;
  return lane === s.lane ? s : { ...s, lane, fireQueued: false };
}

function crossed(s: JourneyState, b: Beat) {
  switch (b.kind) {
    case "jump":
      return s.jump > 0;
    case "slide":
      return s.slide > 0;
    case "turn":
      return s.turned;
    case "zombie":
      return s.hits >= b.armor;
    // Accept a committed final sidestep a little earlier than a drifting one.
    default:
      return Math.abs(s.x - b.lane) < (s.lane === b.lane ? 0.7 : 0.47);
  }
}
function pass(s: JourneyState, b: Beat, rescued = false): JourneyState {
  const gate = b.kind === "diamond";
  return {
    ...s,
    index: s.index + 1,
    chapter: s.chapter + Number(gate),
    hits: 0,
    fireQueued: false,
    turned: false,
    rescued,
    boost: rescued ? null : s.boost,
    pulse: gate ? 1.25 : s.pulse,
    phase: b === GATES.at(-1) ? "arrived" : "running",
  };
}
function advance(s: JourneyState, b: Beat, dt: number): JourneyState {
  const remaining = s.jump * flightTime(s) - dt;
  let next = {
    ...s,
    distance: s.distance + speed(s) * dt,
    time: s.time + dt,
    x: s.x + Math.max(-dt * 6.5, Math.min(dt * 6.5, s.lane - s.x)),
    slide: Math.max(0, s.slide - dt),
    jump: Math.max(0, remaining / flightTime(s)),
    boostedJump: s.boostedJump && remaining > 0,
    pulse: Math.max(0, s.pulse - dt),
    shot: Math.max(0, s.shot - dt),
  };
  if (s.jumpQueued && remaining <= 0) next = launch(next, -remaining);
  return next.fireQueued ? fire(next, b) : next;
}
export function stepJourney(s: JourneyState, ms: number): JourneyState {
  const b = currentBeat(s);
  if (!b || s.phase !== "running" || !(ms > 0)) return s;
  const dt = Math.min(ms, 65) / 1000;
  const p = upcomingPad(s);
  if (p && s.distance + speed(s) * dt >= p.at) {
    // All pads are more than one full frame from either adjacent beat.
    const before = (p.at - s.distance) / speed(s);
    const atPad = advance(s, b, before);
    const taken = Math.abs(atPad.x - p.lane) < 0.46;
    return advance(resolvePad(atPad, p, taken), b, Math.max(0, dt - before));
  }
  // Sample at the obstacle, not the end of a slow frame. A landing just
  // beyond a rail must count at low refresh rates too.
  const toContact = (b.at - s.distance) / speed(s);
  if (dt < toContact) return advance(s, b, dt);
  const next = { ...advance(s, b, toContact), distance: b.at };
  const miss = !crossed(next, b);
  const rescued =
    miss &&
    next.boost === "guard" &&
    b.kind !== "diamond" &&
    b.kind !== "zombie";
  if (miss && !rescued)
    return {
      ...next,
      phase: "retry",
      rescued: false,
      jumpQueued: false,
      fireQueued: false,
    };
  const passed = pass(next, b, rescued);
  const following = currentBeat(passed);
  return following ? advance(passed, following, dt - toContact) : passed;
}
export function retry(s: JourneyState): JourneyState {
  if (s.phase !== "retry") return s;
  const previous = course(s.mode, s.pattern)[s.index - 1]?.at ?? 0;
  // A landmark diamond belongs to the stretch that just ended.
  const start = PLACES.findLast((p) => p.at < s.distance)?.at ?? 0;
  return {
    ...s,
    phase: "running",
    distance: Math.max(previous, start, s.distance - speed(s) * 1.92),
    jump: 0,
    boostedJump: false,
    slide: 0,
    shot: 0,
    turned: false,
    x: s.lane,
  };
}

// A semantic step and an assisted crossing resolve the same beat as physical play.
export function assist(s: JourneyState): JourneyState {
  const b = currentBeat(s);
  if (!b) return s;
  const lane =
    b.kind === "diamond" || b.kind === "dodge" || b.kind === "zombie"
      ? b.lane
      : s.lane;
  return pass(
    {
      ...s,
      distance: b.at,
      lane,
      x: lane,
      phase: "running",
      jump: 0,
      boostedJump: false,
      boost:
        (s.boost === "spring" && b.kind === "jump") ||
        (s.boost === "pulse" && b.kind === "zombie" && b.armor === 2)
          ? null
          : s.boost,
      jumpQueued: false,
      slide: 0,
      shot: 0,
    },
    b,
  );
}
