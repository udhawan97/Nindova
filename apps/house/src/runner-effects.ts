import * as T from "three";
import { locate } from "./chandigarh.js";
import { currentBeat, LANE_WIDTH, type JourneyState } from "./sector-sprint.js";

export const foodColours = {
  spring: "#ffcc47",
  guard: "#82ffab",
  pulse: "#ff9ff9",
} as const;

const sprays = {
  skid: { count: 2, duration: 0.22, size: 0.026 },
  landing: { count: 9, duration: 0.32, size: 0.043 },
  snack: { count: 14, duration: 0.54, size: 0.053 },
  guard: { count: 17, duration: 0.48, size: 0.067 },
  gate: { count: 22, duration: 0.7, size: 0.089 },
  armour: { count: 9, duration: 0.24, size: 0.076 },
  clear: { count: 17, duration: 0.44, size: 0.088 },
};
type Spray = keyof typeof sprays;

export function createRunnerEffects(scene: T.Scene, night: boolean) {
  // Bake the facets so small shards keep their contrast under both skies.
  const crystal = new T.OctahedronGeometry(1);
  const facets = crystal.getAttribute("normal").clone();
  for (let i = 0; i < facets.count; i++) {
    const light = 0.73 + 0.31 * facets.getY(i) + 0.16 * facets.getX(i);
    facets.setXYZ(i, light, light, light);
  }
  crystal.setAttribute("color", facets);
  // One shared draw call for all active trails and bursts.
  const shards = new T.InstancedMesh(
    crystal,
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    72,
  );
  const glint = new T.Color(night ? "#cfffff" : "#fff9cb");
  const dust = night ? "#ffb755" : "#ffcf67";
  const stamp = new T.Object3D();
  const pool = Array.from({ length: 12 }, () => ({
    kind: "skid" as Spray,
    origin: new T.Object3D(),
    tint: new T.Color(),
    start: -Infinity,
    at: 0,
  }));
  let cursor = 0;
  let previous: JourneyState | undefined;
  shards.frustumCulled = false;
  shards.visible = false;
  shards.setColorAt(0, glint);
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shards.instanceColor!.setUsage(T.DynamicDrawUsage);
  scene.add(shards);

  function emit(
    s: JourneyState,
    kind: Spray,
    colour: string,
    at = s.distance,
    lane = s.x,
    y = 0,
  ) {
    const spray = pool[cursor++ % pool.length];
    spray.start = s.time;
    spray.at = at;
    spray.kind = kind;
    spray.tint.set(colour);
    locate(spray.origin, at, lane * LANE_WIDTH, y).updateMatrix();
  }

  function events(s: JourneyState, last: JourneyState) {
    if (
      s.slide &&
      (!last.slide || Math.floor(s.time * 20) !== Math.floor(last.time * 20))
    )
      emit(s, "skid", dust);
    if (last.jump && !s.slide && (!s.jump || s.jump > last.jump))
      emit(s, "landing", dust);
    if (s.boost && s.boost !== last.boost && s.lastPadAt > last.lastPadAt)
      emit(s, "snack", foodColours[s.boost]);
    if (s.rescued && !last.rescued) emit(s, "guard", foodColours.guard);
    if (s.pulse > last.pulse) emit(s, "gate", "#4affff");
    if (
      s.shotTarget != null &&
      s.shot > 0 &&
      (s.shot > last.shot || last.shotTarget !== s.shotTarget)
    ) {
      const target = currentBeat(last);
      if (target?.kind !== "zombie" || target.at !== s.shotTarget) return;
      const armour = s.index === last.index && s.hits < target.armor;
      emit(
        s,
        armour ? "armour" : "clear",
        armour ? "#ffbd35" : "#4affed",
        target.at,
        target.lane,
        armour ? 2.55 : 1.55,
      );
    }
  }

  function draw(s: JourneyState, dt: number) {
    const last = previous;
    previous = s;
    if (
      !last ||
      s.distance < last.distance ||
      s.time < last.time ||
      (!dt && s.index !== last.index)
    ) {
      for (const spray of pool) spray.start = -Infinity;
    } else events(s, last);
    let n = 0;
    for (const spray of pool) {
      const { kind, origin, tint } = spray;
      const { count, duration, size } = sprays[kind];
      const progress = (s.time - spray.start) / duration;
      if (progress >= 1) continue;
      const travel = s.distance - spray.at;
      for (let i = 0; i < count && n < shards.instanceMatrix.count; i++) {
        const stagger = (i * 0.618034) % 1;
        const t = progress * (1 + 0.3 * stagger);
        if (t >= 1) continue;
        const out = t * (2 - t);
        const a =
          (i * 2 * Math.PI) / count + spray.at + (kind === "snack" ? 4 * t : 0);
        const x = Math.cos(a),
          z = Math.sin(a);
        const r = size * (1 - t * t) * (0.7 + 0.6 * stagger);
        if (kind === "skid" || kind === "landing") {
          const spread = kind === "skid" ? 0.23 : 0.65;
          stamp.position.set(
            x * (0.18 + spread * out),
            0.06 + spread * t * (1 - t),
            0.18 + z * 0.22 + out * 0.34,
          );
        } else if (kind === "armour" || kind === "clear") {
          const radius = 0.13 + out * (0.68 + stagger * 0.54);
          stamp.position.set(
            x * radius,
            z * radius - 0.56 * t * t,
            (stagger - 0.5) * out * 1.45,
          );
        } else if (kind === "snack") {
          const radius = 0.72 - 0.36 * t;
          stamp.position.set(
            x * radius,
            0.22 + 1.49 * t + 0.57 * stagger,
            z * radius - travel,
          );
        } else {
          const radius = (kind === "gate" ? 0.65 : 0.4) + 1.27 * out;
          stamp.position.set(
            x * radius,
            0.26 + 0.48 * stagger + 4.8 * t * (1 - t),
            z * radius - 0.8 * travel,
          );
        }
        stamp.scale.set(r, 2.35 * r, r);
        stamp.rotation.set(0.3 + stagger + 4 * t, a, a + 2 * t);
        stamp.updateMatrix();
        shards.setMatrixAt(n, stamp.matrix.premultiply(origin.matrix));
        shards.setColorAt(n++, i % 4 === 0 ? glint : tint);
      }
    }
    shards.count = n;
    shards.visible = n > 0;
    if (n) {
      shards.instanceMatrix.needsUpdate = true;
      shards.instanceColor!.needsUpdate = true;
    }
  }

  function dispose() {
    scene.remove(shards);
    shards.geometry.dispose();
    shards.material.dispose();
    shards.dispose();
  }
  return { draw, dispose };
}
