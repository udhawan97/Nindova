import type { RunnerStyle } from "./runner-styles.js";
import { dish } from "./street-food.js";
import * as T from "three";
import { buildCity, locate, obstacle, palette, road } from "./chandigarh.js";
import { plazaFountains } from "./plaza.js";
import { detour } from "./tricity.js";
import { streetLife } from "./street-life.js";
import {
  createRunnerEffects,
  foodColours as colours,
} from "./runner-effects.js";
import { figure } from "./runner-models.js";
import {
  GATES,
  createJourney,
  RECOIL,
  type Pattern,
  course,
  pads,
  currentBeat,
  height,
  LANE_WIDTH,
  type JourneyState,
  type Mode,
} from "./sector-sprint.js";

function skyline(night: boolean, aspect: number) {
  const c = document.createElement("canvas");
  c.width = Math.min(2048, Math.round((1440 * aspect) / 0.89));
  c.height = Math.round((c.width * 0.89) / aspect);
  const ctx = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.48);
  sky.addColorStop(0, night ? "#141637" : "#58b2d0");
  sky.addColorStop(0.48, night ? "#533f83" : "#ffb676");
  sky.addColorStop(0.83, night ? "#c26b89" : "#ffdf9c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const cx = w * 0.685,
    cy = h * 0.173,
    r = Math.min(h * 0.075, w * 0.102);
  const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 3.9);
  glow.addColorStop(0, night ? "#bbdcff99" : "#ffffbbee");
  glow.addColorStop(1, "#ffffff00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = night ? "#cefaff" : "#fffbd1";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  if (night)
    for (let i = 0; i < 120; i++)
      ctx.fillRect((271 * i) % w, Math.abs(Math.sin(i * 5)) * h * 0.24, 2, 2);
  // A broad distant range and a sharper, greener succession of foothills.
  const ridge = night
    ? ["#95628e", "#705385", "#49456e", "#253052"]
    : ["#db9575", "#a48184", "#667486", "#355965"];
  const base = night ? "#715682" : "#fecb98";
  for (const [layer, color] of ridge.entries()) {
    const floor = 0.222 + layer * 0.037;
    const mist = ctx.createLinearGradient(
      0,
      h * (floor - 0.02),
      0,
      h * (floor + 0.128),
    );
    mist.addColorStop(0, color);
    mist.addColorStop(1, base);
    ctx.fillStyle = mist;
    const path = new Path2D();
    path.moveTo(0, h);
    const points = [];
    for (let i = 0; i <= 180; i++) {
      const u = i / 180,
        n = (u - 0.5) * Math.min(aspect, 2.6) * 65 + layer * 27;
      const x = u * w,
        y =
          h *
          (floor +
            0.032 * Math.sin(n * 0.152) +
            0.013 * Math.cos(n * 0.43) +
            0.008 * Math.cos(n * 0.71) +
            0.003 * Math.sin(n * 2.14));
      path.lineTo(x, y);
      points.push({ x, y });
    }
    path.lineTo(w, h);
    ctx.fill(path);
    ctx.fillStyle = night ? "#e7967420" : "#ffb3683a";
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1],
        curr = points[i];
      if (curr.y < prev.y) continue;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.lineTo(curr.x - 0.034 * h, curr.y + 0.04 * h);
      ctx.fill();
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function createWorld(
  canvas: HTMLCanvasElement,
  mode: Mode,
  pattern: Pattern,
  style: RunnerStyle,
) {
  const night = mode === "zombie";
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
  });
  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: false,
  });
  const camera = new T.PerspectiveCamera(57, 1, 0.12, 145);
  const scene = new T.Scene(),
    kit = palette(),
    { piece } = kit;
  scene.fog = new T.Fog(night ? "#695886" : "#ffcd9d", 30, 128);
  const sun = new T.DirectionalLight(
    night ? 0x90b6ff : 0xffe1b1,
    night ? 1.43 : 2.28,
  );
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -20,
    right: 20,
    bottom: -20,
    top: 20,
    near: 0.1,
    far: 90,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.036;
  renderer.shadowMap.enabled = sun.castShadow = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.add(
    sun,
    sun.target,
    new T.HemisphereLight(
      night ? 0xb4ceff : 0xfff7ed,
      night ? 0xba6784 : 0xf6af9c,
      night ? 1.58 : 1.85,
    ),
  );
  const city = [...buildCity(kit, night), ...detour(kit, night)];
  const residents = streetLife(kit, scene, night);
  const drawFountains = plazaFountains(kit, scene, night);
  for (const chunk of city) scene.add(chunk.mesh);
  // Low cost moving accents. The road itself remains a stable visual reference.
  const air = new T.Group();
  const petal = piece(
    air,
    "globe",
    "#ffffff",
    0,
    0,
    0,
    0.145,
    0.035,
    0.098,
    true,
  );
  air.remove(petal);
  const petals = new T.InstancedMesh(petal.geometry, petal.material, 36);
  petals.frustumCulled = false;
  for (let i = 0; i < petals.count; i++)
    petals.setColorAt(
      i,
      new T.Color(night ? "#ffcd77" : i % 2 ? "#ff912a" : "#ffe25a"),
    );
  air.add(petals);
  const swifts = Array.from({ length: 6 }, (_, i) => {
    const bird = new T.Group();
    const wings = [-1, 1].map((side) =>
      piece(
        bird,
        "pyramid",
        night ? "#dedbef" : "#282d39",
        side * 0.29,
        0,
        0,
        0.17,
        0.82,
        0.25,
        true,
      ),
    );
    bird.position.set(3 * i - 6, 9 + Math.cos(i), -32 - Math.abs(i - 2) * 3);
    air.add(bird);
    return { bird, wings };
  });
  scene.add(air);
  const runner = figure(kit, false, night, style);
  scene.add(runner.root);
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = haloCanvas.height = 128;
  const hc = haloCanvas.getContext("2d")!;
  const glow = hc.createRadialGradient(64, 64, 1, 64, 64, 64);
  glow.addColorStop(0, "#f0ffffdc");
  glow.addColorStop(0.32, "#24e9ff77");
  glow.addColorStop(1, "#00eaff00");
  hc.fillStyle = glow;
  hc.fillRect(0, 0, 128, 128);
  const halo = new T.SpriteMaterial({
    map: new T.CanvasTexture(haloCanvas),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  // Let the player see a dish beyond the previous obstacle before its cue.
  // A backlit plate keeps the food silhouette legible after dark.
  const effects = createRunnerEffects(scene, night);
  const snacks = pads(mode, pattern).map((p) => {
    const frame = locate(new T.Group(), p.at, p.lane * LANE_WIDTH);
    const sign = new T.Group();
    const tint = colours[p.boost];
    piece(frame, "hoop", tint, 0, 0.045, 0, 1.88, 1.88, 1, true).rotation.x =
      Math.PI / 2;
    piece(
      sign,
      "drum",
      "#103546",
      0,
      0,
      -0.4,
      1.63,
      0.11,
      1.63,
      true,
    ).rotation.x = Math.PI / 2;
    piece(sign, "hoop", tint, 0, 0, -0.31, 1.67, 1.67, 1.32, true);
    sign.add(dish(kit, p.boost));
    for (let j = 0; j < 6; j++) {
      const x = Math.cos(j * 1.047) * 1.016,
        y = Math.sin(j * 1.047) * 1.016;
      piece(sign, "globe", tint, x, y, 0, 0.085, 0.12, 0.1, true);
    }
    frame.add(sign);
    scene.add(frame);
    return { p, frame, sign };
  });
  const aura = new T.Group();
  scene.add(aura);
  const rings = Object.entries(colours).map(([boost, colour]) => {
    const hoop = piece(aura, "hoop", colour, 0, 0, 0, 1.32, 1.32, 0.6, true);
    return { hoop, boost };
  });
  const beats = course(mode, pattern).map((b) => {
    const group = new T.Group();
    const enemy = b.kind === "zombie" ? figure(kit, true) : null;
    const x =
      b.kind === "zombie" || b.kind === "diamond" ? b.lane * LANE_WIDTH : 0;
    locate(group, b.at, x);
    const jewel = new T.Group();
    if (enemy) {
      enemy.root.rotation.y = Math.PI;
      enemy.root.scale.setScalar(1.34);
      group.add(enemy.root);
      piece(
        group,
        "hoop",
        "#f3425f",
        0,
        0.06,
        0,
        1.54,
        1.54,
        1,
        true,
      ).rotation.x = Math.PI / 2;
    } else if (b.kind === "diamond") {
      const colors = [
        "#0476ac",
        "#60ffff",
        "#20ceeb",
        "#fffbcc",
        "#00abe2",
        "#befefe",
        "#3891ed",
        "#4fffe7",
      ];
      const positions: number[] = [],
        tints: number[] = [];
      const v = (i: number, y: number, r: number) => [
        Math.cos((i * Math.PI) / 4) * r,
        y,
        Math.sin((i * Math.PI) / 4) * r,
      ];
      for (let i = 0; i < 8; i++) {
        const a = v(i, 0, 0.86),
          b = v(i + 1, 0, 0.86),
          c = v(i + 0.5, 0.39, 0.49),
          d = v(i + 1.5, 0.39, 0.49);
        positions.push(
          ...a,
          ...b,
          0,
          -0.89,
          0,
          ...a,
          ...b,
          ...c,
          ...c,
          ...d,
          ...b,
          ...c,
          ...d,
          0,
          0.39,
          0,
        );
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 3; k++)
            tints.push(...new T.Color(colors[(i + j * 3 + k) % 8]).toArray());
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
      jewel.add(
        new T.Mesh(
          geo,
          new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
        ),
      );
      if (b.at === GATES[4].at) jewel.scale.setScalar(2.25);
      const glowSprite = new T.Sprite(halo);
      glowSprite.scale.setScalar(4.5);
      jewel.add(glowSprite);
      group.add(jewel);
      piece(
        group,
        "hoop",
        "#7dffff",
        0,
        0.06,
        0,
        1.94,
        1.94,
        1,
        true,
      ).rotation.x = Math.PI / 2;
      for (let j = 0; j < 8; j++)
        piece(
          jewel,
          "globe",
          "#fafff3",
          Math.cos(j * 2.45) * 1.08,
          Math.sin(j * 2.45) * 1.08,
          0.2,
          0.061,
          0.142,
          0.061,
          true,
        );
    } else group.add(obstacle(kit, b));
    // Approach marks indicate the correct lane or the take-off zone.
    const marks = new T.Group();
    for (let i = 0; i < 3; i++) {
      const d = b.at - (i * 1.5 + 3.2),
        at = new T.Group();
      locate(at, d, (b.kind === "turn" ? 0 : b.lane) * LANE_WIDTH, 0.042);
      if (b.kind === "turn") at.rotation.y = -b.lane * 1.35 + road(d).yaw;
      for (const side of [-1, 1])
        kit.prop(
          at,
          "block",
          enemy ? "#ff5a64" : b.kind === "diamond" ? "#39faff" : "#ffe68c",
          side * 0.19,
          0,
          0,
          0.51,
          0.021,
          0.094,
          true,
        ).rotation.y = -side * 0.64;
      marks.add(at);
    }
    scene.add(group, kit.batch(marks));
    return { b, group, marks, jewel, enemy };
  });
  const beam = piece(scene, "block", "#65ffff", 0, 0, 0, 1, 1, 1, true);
  const shot = piece(scene, "globe", "#ffe894", 0, 0, 0, 1, 1, 1, true);
  let follow = 0,
    lastX = 0,
    lift = 0,
    bank = 0,
    narrow = 0,
    lastDistance = -1;
  const focus = new T.Object3D();
  const sunOffset = new T.Vector3(-21, 29, -11);
  let slow = 0,
    quality = 2,
    sky: T.CanvasTexture | undefined;
  function draw(s: JourneyState, dt: number, finish = 1) {
    const pan =
      s.phase === "arrived" ? T.MathUtils.smoothstep(finish, 0, 1) : 0;
    if (dt > 0)
      slow = Math.max(0, slow + (dt > (quality === 2 ? 24 : 34) ? 1 : -1));
    if (quality && slow > 16) {
      quality--;
      slow = 0;
      if (!quality) renderer.shadowMap.enabled = false;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(
      devicePixelRatio,
      quality === 2 ? 1.6 : quality ? 1.2 : 1,
      Math.sqrt(
        (quality === 2 ? 2050000 : quality ? 1200000 : 640000) / (w * h),
      ),
    );
    if (
      !sky ||
      canvas.width !== Math.floor(w * scale) ||
      canvas.height !== Math.floor(h * scale)
    ) {
      camera.aspect = w / h;
      narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.62, 1.08);
      camera.fov = 60 + 12 * narrow;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.floor(w * scale), Math.floor(h * scale), false);
      sky?.dispose();
      scene.background = sky = skyline(night, camera.aspect);
    }
    const d = s.distance;
    residents.draw(s);
    drawFountains(d, s.time);
    locate(air, d);
    const theta = road(d).yaw;
    if (sky) {
      // Offset the two horizons gently through the turns.
      sky.repeat.x = 0.89;
      sky.offset.x = 0.055 - 0.048 * Math.sin(theta);
    }
    petals.visible = !!quality && (d < 410 || (d > 855 && d < 1155));
    if (petals.visible) {
      for (let i = 0; i < petals.count; i++) {
        const age = (i * 0.618 + s.time * 0.29) % 1;
        petal.position.set(
          (i % 2 ? 1 : -1) * (4 + Math.sin(i + s.time) * 1.8 - age * 2.7),
          5.8 * (1 - age),
          4 - ((i * 13.73 + 2000 - d * 0.85) % 35),
        );
        petal.rotation.set(i + s.time * 4, s.time * 2.35, i + age * 8);
        petal.updateMatrix();
        petals.setMatrixAt(i, petal.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    }
    swifts.forEach(({ bird, wings }, i) => {
      bird.position.x = 34 * Math.sin(0.184 * s.time) + i * 2.35 - 5;
      bird.position.y = 9.7 + i * 0.57 + Math.sin(s.time * 1.28 + i * 0.51);
      wings.forEach((wing, j) => {
        wing.rotation.z =
          (j ? 1 : -1) * (Math.PI / 2 + 0.42 * Math.sin(s.time * 7 + i));
      });
    });
    for (const chunk of city)
      chunk.mesh.visible = chunk.d <= d + 110 && chunk.d >= d - 87;
    for (const { p, frame, sign } of snacks) {
      frame.visible = p.at > Math.max(s.lastPadAt, d) && p.at - d < 38;
      if (frame.visible) {
        sign.scale.setScalar(Math.min(1, (38 - p.at + d) / 9));
        sign.position.y = 1.45 + 0.1 * Math.sin(s.time * 4);
        sign.rotation.y = 0.26 * Math.sin(3 * s.time);
      }
    }
    const rescued = s.rescued && !s.boost;
    const active = s.boostedJump ? "spring" : rescued ? "guard" : s.boost;
    locate(aura, d, s.x * LANE_WIDTH, height(s) + 0.19);
    for (const { hoop, boost } of rings) {
      hoop.visible = active === boost;
      if (!hoop.visible) continue;
      const size = rescued ? 1.93 : 1.4 + 0.12 * Math.sin(s.time * 8);
      hoop.scale.set(size, size, 0.7);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = rescued ? 0.5 + 0.46 * Math.sin(s.time * 8) : 0;
    }
    for (const { b, group, marks, jewel, enemy } of beats) {
      const gap = b.at - d;
      group.visible = gap > (b.kind === "slide" ? -0.2 : -2.5) && gap < 85;
      marks.visible = gap > 0 && gap < 45;
      if (!group.visible) continue;
      if (enemy) {
        const active = currentBeat(s) === b;
        group.visible = gap > 0 && (!active || s.hits < b.armor);
        if (active && s.hits >= b.armor) marks.visible = false;
        if (group.visible)
          enemy.pose(s, b.armor === 2 && (!active || !s.hits), dt);
        enemy.root.position.x = 0.11 * Math.sin(s.time * 7);
      } else if (b.kind === "diamond") {
        const arrived = s.phase === "arrived" && b.at === GATES[4].at;
        group.visible = gap > 0 || arrived;
        if (arrived) locate(group, d + 6 * pan, 3.75 * pan, 1.54 * pan);
        jewel.rotation.y = s.time * 2.5;
        jewel.position.y =
          (b.at === GATES[4].at ? 2.34 : 1.43) + 0.14 * Math.sin(4 * s.time);
      }
    }
    locate(runner.root, d, s.x * LANE_WIDTH);
    const seconds = Math.min(65, dt) / 1000;
    const rise = height(s) * 0.24 - (s.slide ? 0.14 : 0);
    if (seconds > 0) {
      const lateral = T.MathUtils.clamp((s.x - lastX) / (seconds * 6), -1, 1);
      const corner = Math.sin(theta - road(d + 9).yaw);
      bank = T.MathUtils.damp(bank, lateral + corner * 0.65, 19, seconds);
      follow = T.MathUtils.damp(follow, s.x, 14, seconds);
      lift = T.MathUtils.damp(lift, rise, 15, seconds);
    } else if (lastDistance !== d || lastX !== s.x || s.phase === "retry") {
      follow = s.x;
      lift = rise;
      bank = 0;
    }
    lastX = s.x;
    if (dt || lastDistance !== d) runner.pose(s, false, Math.min(dt, 65), bank);
    lastDistance = d;
    effects.draw(s, dt);
    beam.visible = shot.visible = night && s.shot > 0.055;
    if (shot.visible && runner.muzzle) {
      runner.muzzle.getWorldPosition(shot.position);
      const strength = s.shot / RECOIL;
      shot.scale.setScalar(0.46 * strength);
      const target = currentBeat(s);
      if (s.shotTarget !== null && target?.at === s.shotTarget) {
        locate(focus, target.at, target.lane * LANE_WIDTH, 1.55);
        beam.visible = target.at > d + 1.5;
      } else if (s.shotTarget !== null) beam.visible = false;
      else
        focus.position
          .set(0, 0, -s.shotLength)
          .applyQuaternion(runner.root.quaternion)
          .add(shot.position);
      beam.position.lerpVectors(shot.position, focus.position, 0.5);
      beam.lookAt(focus.position);
      beam.scale.set(
        0.09 * strength,
        0.09 * strength,
        shot.position.distanceTo(focus.position),
      );
    }
    // Keep the nearest lane visible on narrow screens without snapping the horizon.
    const tracking = T.MathUtils.lerp(follow, s.x, 0.22 + 0.33 * narrow);
    locate(
      focus,
      d - 6.55 - 0.55 * narrow,
      tracking * LANE_WIDTH * (0.37 + 0.25 * narrow),
      3.8 + 0.55 * narrow + lift,
    );
    camera.position.copy(focus.position);
    if (pan)
      camera.position.lerp(locate(focus, d - 5, -2.4, 2.35).position, pan);
    locate(
      focus,
      d + 7 - 2 * pan,
      T.MathUtils.lerp(tracking * 0.76, 3.2, pan),
      T.MathUtils.lerp(1.31 + 0.41 * narrow, 1.7, pan),
    );
    camera.lookAt(focus.position);
    sun.target.position.copy(focus.position);
    sun.position.copy(focus.position).add(sunOffset);
    renderer.render(scene, camera);
  }
  function dispose() {
    residents.dispose();
    effects.dispose();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (
        o instanceof T.Mesh &&
        o.material instanceof T.MeshBasicMaterial &&
        o.material.vertexColors
      ) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    sky?.dispose();
    halo.map?.dispose();
    halo.dispose();
    sun.shadow.dispose();
    kit.dispose();
    renderer.dispose();
  }
  return { draw, dispose };
}

// Draw on selection only. The wardrobe uses the same rig as both streets.
export function createPreview(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw new Error("Preview unavailable");
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene(),
    kit = palette();
  const camera = new T.OrthographicCamera(-1, 1, 1.24, -1.24, 0.1, 10);
  camera.position.set(0, 1.72, 5);
  camera.lookAt(0, 1.08, 0);
  const sun = new T.DirectionalLight(0xffefce, 2.35);
  sun.position.set(3, 5, 5);
  const rim = new T.DirectionalLight(0xffe097, 2.8);
  rim.position.set(-3, 3, -4);
  scene.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xffc3a0, 1.75));
  let model: T.Group | undefined;
  function clear() {
    if (!model) return;
    scene.remove(model);
    model.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
    });
  }
  return {
    draw(style: RunnerStyle, back: boolean) {
      clear();
      const runner = figure(kit, false, false, style);
      runner.pose({ ...createJourney(), phase: "arrived" });
      model = runner.root;
      model.rotation.y = back ? -0.41 : 2.76;
      scene.add(model);
      renderer.render(scene, camera);
    },
    dispose() {
      clear();
      kit.dispose();
      renderer.dispose();
    },
  };
}
