import { dish } from "./street-food.js";
import * as T from "three";
import { buildCity, locate, obstacle, palette, road } from "./chandigarh.js";
import { detour } from "./tricity.js";
import { streetLife } from "./street-life.js";
import { figure } from "./runner-models.js";
import {
  GATES,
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
  for (const chunk of city) scene.add(chunk.mesh);
  // Low cost moving accents. The road itself remains a stable visual reference.
  const air = new T.Group();
  const petals = Array.from({ length: 36 }, (_, i) =>
    piece(
      air,
      "globe",
      night ? "#ffcd77" : i % 2 ? "#ff912a" : "#ffe25a",
      0,
      0,
      0,
      0.145,
      0.035,
      0.098,
      true,
    ),
  );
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
  const runner = figure(kit, false, night);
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
  const colours = { spring: "#ffcc47", guard: "#82ffab", pulse: "#ff9ff9" };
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
        piece(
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
    scene.add(group, marks);
    return { b, group, marks, jewel, enemy };
  });
  const beam = piece(
    runner.root,
    "block",
    "#49ffff",
    0.31,
    1.4,
    0,
    0.077,
    0.077,
    1,
    true,
  );
  const shot = piece(
    runner.root,
    "globe",
    "#ffe894",
    0.31,
    1.4,
    -1.41,
    0.42,
    0.42,
    0.42,
    true,
  );
  const burst = new T.Group();
  for (let i = 0; i < 28; i++)
    piece(
      burst,
      "globe",
      i % 2 ? "#ffffbf" : "#21efff",
      Math.sin(i * 3.42),
      Math.cos(i * 3.42),
      Math.sin(i * 5.134),
      0.047,
      0.08,
      0.05,
      true,
    );
  scene.add(burst);
  const focus = new T.Object3D();
  const sunOffset = new T.Vector3(-21, 29, -11);
  let slow = 0,
    low = false,
    sky: T.CanvasTexture | undefined;
  function draw(s: JourneyState, dt: number) {
    if (dt > 34) slow++;
    else slow = Math.max(0, slow - 1);
    if (!low && slow > 16) {
      low = true;
      renderer.shadowMap.enabled = false;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(
      devicePixelRatio,
      low ? 1 : 1.6,
      Math.sqrt((low ? 640000 : 2050000) / (w * h)),
    );
    if (
      !sky ||
      canvas.width !== Math.floor(w * scale) ||
      canvas.height !== Math.floor(h * scale)
    ) {
      camera.aspect = w / h;
      camera.fov = camera.aspect < 0.8 ? 72 : 60;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.floor(w * scale), Math.floor(h * scale), false);
      sky?.dispose();
      scene.background = sky = skyline(night, camera.aspect);
    }
    const d = s.distance;
    residents.draw(s);
    locate(air, d);
    const theta = road(d).yaw;
    if (sky) {
      // Offset the two horizons gently through the turns.
      sky.repeat.x = 0.89;
      sky.offset.x = 0.055 - 0.048 * Math.sin(theta);
    }
    petals.forEach((m, i) => {
      const age = (i * 0.618 + s.time * 0.29) % 1;
      m.visible = !low && (d < 410 || (d > 855 && d < 1155));
      m.position.set(
        (i % 2 ? 1 : -1) * (4 + Math.sin(i + s.time) * 1.8 - age * 2.7),
        5.8 * (1 - age),
        4 - ((i * 13.73 + 2000 - d * 0.85) % 35),
      );
      m.rotation.set(i + s.time * 4, s.time * 2.35, i + age * 8);
    });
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
    let hit = false;
    for (const { b, group, marks, jewel, enemy } of beats) {
      const gap = b.at - d;
      group.visible = gap > (b.kind === "slide" ? -0.2 : -2.5) && gap < 85;
      marks.visible = gap > 0 && gap < 45;
      if (!group.visible) continue;
      if (enemy) {
        const active = currentBeat(s) === b;
        group.visible = gap > 0 && (!active || s.hits < b.armor);
        if (active && !group.visible && s.shot > 0) hit = true;
        if (active && s.hits >= b.armor) marks.visible = false;
        enemy.pose(s, b.armor === 2 && (!active || !s.hits));
        enemy.root.position.x = 0.11 * Math.sin(s.time * 7);
      } else if (b.kind === "diamond") {
        const arrived = s.phase === "arrived" && b.at === GATES[4].at;
        group.visible = gap > 0 || arrived;
        if (arrived) locate(group, d + 6, 3.6, 1.1);
        jewel.rotation.y = s.time * 2.5;
        jewel.position.y =
          (b.at === GATES[4].at ? 2.34 : 1.43) + 0.14 * Math.sin(4 * s.time);
      }
    }
    locate(runner.root, d, s.x * LANE_WIDTH);
    runner.pose(s);
    beam.visible = shot.visible = night && s.shot > 0.065;
    beam.position.z = -1.35 - s.shotLength / 2;
    beam.scale.z = s.shotLength;
    shot.rotation.x = s.time * 25;
    burst.visible = s.pulse > 0.63 || hit;
    if (burst.visible) {
      locate(burst, d + (hit ? s.shotLength : 0), s.lane * LANE_WIDTH, 1.35);
      burst.scale.setScalar(
        hit ? 1 + (0.19 - s.shot) * 11 : 1 + (1.25 - s.pulse) * 6,
      );
    }
    const narrow = camera.aspect < 0.8;
    locate(
      focus,
      d - (narrow ? 7.1 : 6.55),
      s.x * LANE_WIDTH * (narrow ? 0.62 : 0.37),
      (narrow ? 4.35 : 3.8) + height(s) * 0.24,
    );
    camera.position.copy(focus.position);
    locate(focus, d + 7, s.x * 0.76, narrow ? 1.72 : 1.31);
    if (s.phase === "arrived") {
      // Frame the crown against the lake once the final approach is over.
      locate(focus, d - 5, -2.4, 2.35);
      camera.position.copy(focus.position);
      locate(focus, d + 5, 3.2, 1.7);
    }
    camera.lookAt(focus.position);
    sun.target.position.copy(focus.position);
    sun.position.copy(focus.position).add(sunOffset);
    renderer.render(scene, camera);
  }
  function dispose() {
    residents.dispose();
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
