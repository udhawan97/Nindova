import * as T from "three";
import { locate, type Kit } from "./chandigarh.js";
import type { JourneyState } from "./sector-sprint.js";

const navy = "#173243",
  charcoal = "#202132",
  paper = "#ffebb7",
  chrome = "#a9c9c8",
  mango = "#ffb91e",
  teal = "#007c77",
  red = "#de432b";
const shirts = [
  "#f58432",
  "#d33564",
  teal,
  "#419ccb",
  "#773579",
  paper,
  "#1c5981",
  "#ae3721",
  mango,
  "#5e8553",
];
const skins = ["#ac5d34", "#975136", "#d98b5b", "#88432a", "#bb7547", "#e79c6d"];
const trousers = [navy, "#395a72", "#683442", "#483045", "#584934"];
const pi = Math.PI;
type Pose = "chat" | "walk" | "jog" | "tea" | "bat" | "bowl" | "bike" | "scooter" | "photo" | "sell";
type Shape = "block" | "globe" | "taper" | "drum" | "hoop";

// Coordinates are sidewalk positions in the same road frame as the architecture.
// The small groups have clear standing space between trees, signs and shop bays.
const conversations = [
  [12, -5.25],
  [33, 5.2],
  [58, -5.32],
  [92, -5.16],
  [96, 5.46],
  [116, -5.25],
  [138, 5.37],
  [184, 5.18],
  [204, -5.44],
  [228, -5.18],
  [259, -5.26],
  [280, 5.35],
  [300, -5.28],
  [315, 5.5],
  [349, 5.23],
  [388, -5.49],
  [420, 6.4],
  [438, -6.22],
  [455, 5.76],
  [464, -8.65],
  [487, 6.61],
  [503, -5.61],
  [527, 6.14],
  [549, -5.69],
  [565, 7.77],
  [592, 5.86],
  [618, -5.71],
  [663, -10.6],
  [725, -10.87],
  [742, 6.58],
  [789, -6.7],
  [818, 5.5],
  [833, -5.6],
  [891, -6.12],
  [919, 5.65],
  [956, -5.11],
  [994, 5.45],
  [1014, -5.46],
  [1052, 5.59],
  [1093, -5.32],
  [1137, 5.7],
  [1163, -5.25],
  [1208, -5.29],
  [1278, -5.51],
  [1328, -5.18],
  [1377, -5.37],
];
// Distance, lateral position, half length of a clear walking corridor.
const walks = [
  [36, -7.71, 5],
  [71, -7.71, 7],
  [90, 7.71, 5],
  [134, 7.48, 5],
  [155, 7.71, 5],
  [188, -7.71, 7],
  [249, -7.49, 11],
  [288, -7.71, 5],
  [331, 7.48, 8],
  [379, -7.71, 9],
  [399, 7.71, 6],
  [425, 9, 8],
  [460, -5.64, 6],
  [496, 9.47, 11],
  [505, 5.48, 6],
  [528, -8.94, 7],
  [553, 5.43, 8],
  [572, -5.51, 8],
  [606, 5.7, 9],
  [628, 5.6, 5],
  [740, 4.99, 3],
  [777, 6.04, 7],
  [803, -5.4, 8],
  [842, -5.58, 6],
  [868, 5.05, 5],
  [909, -7.48, 6],
  [941, 5.05, 6],
  [987, -7.5, 6],
  [1032, 5.02, 5],
  [1064, -7.5, 8],
  [1085, 5.03, 6],
  [1143, -5.11, 5],
];
// Signed sideways offset determines which way a customer faces.
const carts = [
  [64, 5.54],
  [125, 5.57],
  [212, -5.45],
  [336, 5.51],
  [435, 6.51],
  [531, 6.12],
  [600, 7.5],
  [1183, -5.5],
  [1350, -5.47],
];
const autos = [
  [36, -5.19],
  [80, 5.21],
  [140, -5.35],
  [192, 5.25],
  [268, -5.22],
  [356, -5.46],
  [392, 5.27],
  [977, 5.35],
];

export function streetLife(kit: Kit, scene: T.Scene, night: boolean) {
  // Reuse the city's geometry and paint. Only the instance buffers belong to
  // this layer. One mesh per primitive serves the entire visible neighbourhood.
  const sample = new T.Group();
  const pool = (shape: Shape, capacity: number) => {
    const part = kit.piece(sample, shape, "#ffffff", 0, 0, 0, 1, 1, 1);
    const m = new T.InstancedMesh(part.geometry, part.material, capacity);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0, new T.Color(0xffffff));
    m.instanceColor!.setUsage(T.DynamicDrawUsage);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  const shapes = {
    block: pool("block", 140),
    globe: pool("globe", 360),
    drum: pool("drum", 350),
    taper: pool("taper", 32),
    hoop: pool("hoop", 8),
  };
  const batches = Object.values(shapes);
  const origin = new T.Object3D(),
    part = new T.Object3D(),
    v = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const colors = new Map<string, T.Color>();
  function stamp(shape: Shape, color: string) {
    const mesh = shapes[shape];
    if (!colors.has(color)) colors.set(color, new T.Color(color));
    part.updateMatrix();
    mesh.setMatrixAt(mesh.count, part.matrix.premultiply(origin.matrix));
    mesh.setColorAt(mesh.count++, colors.get(color)!);
  }
  function put(
    shape: Shape,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz);
    part.scale.set(w, h, l);
    stamp(shape, color);
  }
  function rod(
    color: string,
    r: number,
    x: number,
    y: number,
    z: number,
    ex: number,
    ey: number,
    ez: number,
  ) {
    v.set(ex - x, ey - y, ez - z);
    part.position.set((x + ex) / 2, (y + ey) / 2, (z + ez) / 2);
    part.scale.set(r, v.length(), r);
    part.quaternion.setFromUnitVectors(up, v.normalize());
    stamp("drum", color);
  }
  let distance = 0,
    time = 0;
  function visible(d: number) {
    return d > distance - 11 && d < distance + 130;
  }
  function place(d: number, x: number, angle: number, y = 0.032, scale = 1) {
    locate(origin, d, x, y);
    origin.rotation.y += angle;
    origin.scale.setScalar(scale);
    origin.updateMatrix();
  }
  const shade = night ? "#282334" : "#604738";
  function shadow(w: number, l: number) {
    put("drum", shade, 0, 0.007, 0, w, 0.012, l);
  }

  // Faces local -Z. Legs use the hip and the actual pedal or shoe position
  // as endpoints, with a two-link knee so feet stay on their intended surface.
  function adult(d: number, x: number, yaw: number, id: number, pose: Pose, phase: number, y = 0.032) {
    if (night || !visible(d)) return;
    const bat = pose === "bat",
      bowl = pose === "bowl",
      tea = pose === "tea",
      scooter = pose === "scooter",
      bike = pose === "bike" || scooter;
    const moving = pose === "walk" || pose === "jog",
      jog = pose === "jog";
    const top = bat || bowl ? paper : shirts[id % shirts.length],
      legs = bat || bowl ? paper : trousers[id % trousers.length];
    const skin = skins[(id * 5) % skins.length],
      hair = id % 9 === 0 ? "#b8a99a" : "#291929";
    const scale = bike || tea || bat || bowl ? 1 : 0.91 + 0.035 * (id % 5);
    place(d, x, yaw, y, scale);
    const stride = Math.sin(phase);
    const hip = scooter
      ? 0.849
      : tea
        ? 0.69
        : bike
          ? 0.92
          : bat
            ? 0.76
            : moving
              ? 0.819 + stride * stride * (jog ? 0.061 : 0.028)
              : 0.872;
    const forward = scooter ? -0.09 : bike ? -0.23 : jog || bat ? -0.105 : -0.026;
    if (!tea) shadow(bike ? 0.51 : 0.61, bike ? 1.6 : 0.46);
    for (const side of [-1, 1]) {
      const footX = side * (bat ? 0.22 : bike ? 0.17 : 0.116);
      const footZ = scooter
        ? -0.245
        : bike
          ? -0.105 + side * 0.166 * Math.cos(phase)
          : tea
            ? -0.44
            : moving
              ? side * stride * (jog ? 0.41 : 0.306)
              : side * 0.07;
      const lift = moving ? Math.max(0, -side * Math.cos(phase)) * (jog ? 0.36 : 0.15) : 0;
      const ankle = scooter ? 0.421 : bike ? 0.344 + side * 0.166 * stride : 0.097 + lift;
      const dy = hip - ankle,
        offset = Math.sqrt(Math.max(0, 0.417 ** 2 - (dy * dy + footZ * footZ) / 4)) / Math.hypot(dy, footZ);
      const kneeY = (hip + ankle) / 2 - footZ * offset,
        kneeZ = footZ / 2 - dy * offset;
      rod(legs, 0.184, side * 0.105, hip, 0, footX, kneeY, kneeZ);
      rod(legs, 0.144, footX, kneeY, kneeZ, footX, ankle, footZ);
      put("globe", bat || jog ? paper : navy, footX, ankle - 0.026, footZ - 0.041, 0.172, 0.133, 0.299);
      if (bat) put("block", paper, footX, 0.288, footZ - 0.084, 0.189, 0.404, 0.06);
    }
    const shoulder = hip + 0.482;
    put("globe", top, 0, hip + 0.25, forward * 0.5, 0.533, 0.674, 0.38, forward * 1.75);
    if (id % 3 === 1 && !bike && !bat && !bowl && !tea && !jog) {
      put("taper", top, 0, hip + 0.038, 0, 0.552, 0.498, 0.418);
      put("block", paper, 0.112, shoulder - 0.134, forward - 0.173, 0.091, 0.46, 0.044);
    }
    const headY = shoulder + 0.312,
      headZ = forward * 1.12;
    put("drum", skin, 0, shoulder + 0.097, headZ, 0.168, 0.22, 0.166);
    put("globe", skin, 0, headY, headZ, 0.361, 0.439, 0.382);
    put("globe", bat ? navy : bike ? mango : hair, 0, headY + 0.103, headZ + 0.032, 0.415, 0.312, 0.429);
    const wrap = id % 4 === 0 && !bike && !bat && !jog;
    if (wrap) {
      const cloth = [mango, "#2354a7", "#9b203c"][(id / 4) % 3];
      put("globe", cloth, 0, headY + 0.175, headZ, 0.493, 0.389, 0.486);
      put("globe", cloth, 0, headY + 0.121, headZ, 0.497, 0.16, 0.476, 0, 0, 0.211);
    } else if (id % 2 && !bike && !bat)
      put("globe", hair, 0, headY + 0.129, headZ + 0.2, 0.187, 0.203, 0.173);
    if (bike || bat || jog)
      put("block", bat ? navy : mango, 0, headY + 0.12, headZ - 0.14, 0.36, 0.048, 0.334);
    if (wrap) put("globe", hair, 0, headY - 0.131, headZ - 0.034, 0.334, 0.185, 0.316);
    for (const side of [-1, 1]) {
      put("globe", navy, side * 0.078, headY + 0.012, headZ - 0.177, 0.034, 0.04, 0.03);
      const gesture = Math.sin(phase + side);
      if (bowl && side === 1) {
        const arm = Math.max(-pi, Math.min(pi, Math.sin(phase) * 4.1));
        const reach = Math.cos(phase) > 0 ? arm : pi;
        const hy = shoulder + Math.cos(reach) * 0.612;
        const hz = forward - Math.sin(reach) * 0.612;
        rod(top, 0.151, 0.191, shoulder, forward, 0.282, (shoulder + hy) / 2, (forward + hz) / 2);
        rod(skin, 0.102, 0.282, (shoulder + hy) / 2, (forward + hz) / 2, 0.284, hy, hz);
        put("globe", skin, 0.284, hy, hz, 0.13, 0.14, 0.13);
        continue;
      }
      const elbowZ = forward + (moving ? -side * stride * 0.219 : bike ? -0.18 : -0.07);
      const elbowY = shoulder - (pose === "photo" ? 0.049 : moving ? 0.238 : 0.28);
      const handZ = bike
        ? -0.49
        : tea
          ? -0.38
          : bat
            ? -0.375
            : pose === "photo"
              ? -0.326
              : elbowZ - (jog ? 0.264 : moving ? 0.105 : 0.192);
      const handY = bike
        ? 1.131
        : tea
          ? 1.02
          : bat
            ? 0.96
            : pose === "photo"
              ? headY
              : moving
                ? elbowY - (jog ? 0.02 : 0.216)
                : elbowY + (side < 0 ? 0.144 * gesture + 0.099 : -0.087);
      const handX = side * (bat || pose === "photo" ? 0.091 : 0.266);
      rod(top, 0.151, side * 0.196, shoulder, forward, side * 0.275, elbowY, elbowZ);
      rod(skin, 0.092, side * 0.275, elbowY, elbowZ, handX, handY, handZ);
      put("globe", skin, handX, handY, handZ, 0.125, 0.136, 0.121);
    }
    if (tea) put("drum", paper, 0.237, 1.048, -0.39, 0.115, 0.158, 0.115);
    if (pose === "photo") put("block", navy, 0, headY, -0.38, 0.24, 0.137, 0.066);
    if (id % 3 === 2 && moving && !jog) put("block", "#b55126", 0, hip + 0.277, 0.159, 0.386, 0.462, 0.174);
    if (bat) {
      const t = (phase / (pi * 2)) % 1;
      const a = 0.21 + 1.43 * Math.max(0, Math.cos((t - 0.51) * 13)) * (Math.abs(t - 0.51) < 0.15 ? 1 : 0);
      const by = Math.cos(a),
        bz = Math.sin(a);
      rod(navy, 0.069, 0, 1, -0.36, 0, 0.96 - by * 0.24, -0.375 - bz * 0.24);
      put("block", "#e9b866", 0, 0.96 - by * 0.527, -0.375 - bz * 0.527, 0.182, 0.605, 0.068, a);
      // Each pair shares a clock. Release, one bounce, bat contact at 42%,
      // then a low return towards the bowler, just short of the far wicket.
      if (t < 0.88) {
        const travel = t < 0.42 ? 1 - t / 0.42 : (t - 0.42) / 0.46;
        const h =
          t < 0.29
            ? 1.92 * (1 - (t / 0.29) ** 2)
            : t < 0.42
              ? (0.287 * (t - 0.29)) / 0.13
              : 0.287 * (1 - travel) + 4.9 * travel * (1 - travel);
        put("globe", red, -0.284 * travel, 0.07 + h, -0.98 - 16.69 * travel, 0.13, 0.13, 0.13);
      }
    }
  }

  function bicycle(d: number, x: number, id: number) {
    if (!visible(d)) return;
    const spin = d / 0.33;
    place(d, x, pi, 0.046);
    for (const side of [-1, 1]) {
      const z = 0.53 * side;
      put("hoop", charcoal, 0, 0.354, z, 0.649, 0.649, 0.649, 0, pi / 2);
      for (let k = 0; k < 3; k++) {
        const a = spin + (k * pi) / 3;
        rod(
          chrome,
          0.014,
          0,
          0.354 + 0.3 * Math.sin(a),
          z + 0.3 * Math.cos(a),
          0,
          0.354 - 0.3 * Math.sin(a),
          z - 0.3 * Math.cos(a),
        );
      }
      rod(red, 0.048, 0, 0.354, z, 0, 0.904, side * 0.03);
      rod(red, 0.043, 0, 0.354, z, 0, 0.347, -0.093);
    }
    rod(navy, 0.052, 0, 0.354, -0.53, 0, 1.133, -0.49);
    rod(red, 0.065, 0, 0.815, 0, 0, 0.795, -0.49);
    put("block", navy, 0, 1.133, -0.49, 0.627, 0.058, 0.072);
    put("block", navy, 0, 0.863, 0, 0.212, 0.081, 0.283);
    adult(d, x, pi, id, "bike", spin * 0.4, 0.046);
  }
  function moped(d: number) {
    if (!visible(d)) return;
    place(d, 5.16, pi, 0.046);
    for (const side of [-1, 1]) {
      put("drum", charcoal, 0, 0.216, side * 0.565, 0.429, 0.136, 0.429, 0, 0, pi / 2);
      put("drum", chrome, 0, 0.216, side * 0.565, 0.247, 0.166, 0.247, 0, 0, pi / 2);
      rod(navy, 0.018, side * 0.233, 1.15, -0.48, side * 0.32, 1.291, -0.59);
      put("globe", chrome, side * 0.32, 1.291, -0.58, 0.133, 0.087, 0.082);
    }
    put("globe", red, 0, 0.527, 0.215, 0.535, 0.547, 1.087);
    put("block", navy, 0, 0.327, -0.176, 0.33, 0.067, 0.52);
    put("globe", navy, 0, 0.773, 0.193, 0.435, 0.126, 0.725);
    put("globe", red, 0, 0.672, -0.548, 0.522, 0.855, 0.282, 0.229);
    put("block", chrome, 0, 1.13, -0.49, 0.627, 0.052, 0.08);
    put("globe", red, 0, 1.106, -0.526, 0.378, 0.231, 0.303);
    put("globe", paper, 0, 1.111, -0.632, 0.199, 0.176, 0.13);
    adult(d, 5.16, pi, 6, "scooter", 0, 0.046);
  }
  function auto(d: number, x: number, yaw: number, inTraffic = false) {
    if (!visible(d)) return;
    place(d, x, yaw, inTraffic ? 0.046 : 0.032);
    shadow(1.34, 2.45);
    for (const side of [-1, 1]) {
      put("drum", charcoal, side * 0.595, 0.27, 0.79, 0.534, 0.15, 0.534, 0, 0, pi / 2);
      put("drum", chrome, side * 0.595, 0.27, 0.79, 0.311, 0.169, 0.311, 0, 0, pi / 2);
      put("block", navy, side * 0.601, 1.291, -0.813, 0.075, 0.931, 0.065, -0.262);
      put("globe", paper, side * 0.422, 0.746, -1.15, 0.245, 0.248, 0.104);
      put("block", red, side * 0.511, 0.742, 1.168, 0.184, 0.158, 0.058);
      put("block", navy, side * 0.61, 1.301, 0.876, 0.085, 0.994, 0.127);
      put("globe", charcoal, side * 0.738, 1.25, -0.878, 0.176, 0.143, 0.108);
    }
    put("drum", charcoal, 0, 0.27, -1.062, 0.537, 0.172, 0.537, 0, 0, pi / 2);
    put("block", teal, 0, 0.674, 0, 1.327, 0.521, 2.313);
    put("block", navy, 0, 0.944, 0.52, 1.139, 0.13, 0.513);
    put("block", mango, 0, 1.318, 1.011, 1.316, 0.837, 0.287);
    put("block", "#375d65", 0, 1.313, -0.8, 1.155, 0.819, 0.054, -0.262);
    put("block", charcoal, 0, 1.362, 1.163, 0.803, 0.317, 0.03);
    put("block", mango, 0, 1.781, 0.168, 1.447, 0.228, 2.091);
    put("block", mango, 0, 1.004, -1.104, 1.326, 0.154, 0.134);
    put("block", paper, 0, 0.67, -1.175, 0.407, 0.139, 0.04);
    if (inTraffic && !night) {
      put("globe", paper, 0, 1.123, -0.184, 0.496, 0.525, 0.387);
      put("globe", skins[0], 0, 1.487, -0.217, 0.32, 0.375, 0.335);
      put("globe", charcoal, 0, 1.579, -0.211, 0.368, 0.232, 0.387);
      for (const side of [-1, 1])
        rod(skins[0], 0.099, side * 0.201, 1.228, -0.186, side * 0.177, 1.119, -0.545);
    }
  }
  function market(d: number, x: number, id: number) {
    if (!visible(d)) return;
    const yaw = (Math.sign(x) * pi) / 2;
    place(d, x, yaw);
    shadow(2.3, 0.91);
    for (const side of [-1, 1]) {
      put("drum", charcoal, 0.75 * side, 0.31, 0, 0.605, 0.097, 0.605, 0, 0, pi / 2);
      put("drum", chrome, 0.75 * side, 0.31, 0, 0.406, 0.105, 0.406, 0, 0, pi / 2);
      put("block", navy, side * 0.966, 1.42, 0, 0.066, 1.77, 0.065);
    }
    put("block", "#a04629", 0, 0.709, 0, 2.074, 0.297, 1.026);
    for (let k = -4; k <= 4; k++) {
      put("block", k % 2 ? paper : id % 2 ? red : teal, k * 0.247, 2.15, 0, 0.25, 0.118, 1.53, -0.147);
      for (let j = 0; j < 2; j++)
        put("globe", j ? mango : "#94b637", k * 0.198, 0.925, -0.326 + 0.24 * j, 0.24, 0.225, 0.23);
    }
    adult(d, x + Math.sign(x) * 0.772, yaw, id, "sell", time * 2.8 + id);
    if (id % 2 === 0) adult(d + 0.381, x - Math.sign(x) * 0.868, -yaw, id + 7, "chat", time * 2.14);
  }
  function draw(s: JourneyState) {
    distance = s.distance;
    time = s.time;
    for (const mesh of batches) mesh.count = 0;
    for (const [d, x] of autos) auto(d, x, x > 0 ? pi - 0.133 : 0.132);
    carts.forEach(([d, x], i) => market(d, x, i + 4));
    // Short, separated museum service road. Incoming vehicles stay in their
    // own lane and approach only as the runner enters this block.
    if (distance > 90 && distance < 289) {
      place(247, 5.899, 0, 0.036);
      put("block", "#737278", 0, 0, 0, 3.49, 0.019, 54);
      for (let i = -6; i <= 6; i++) put("block", paper, 0.39, 0.018, i * 4, 0.056, 0.013, 1.29);
      if (night) auto(245, 5.19, pi, true);
      else {
        auto(Math.max(222, Math.min(272, 245 - (distance - 219) * 0.419)), 5.14, pi, true);
        moped(Math.max(222, Math.min(272, 261 - (distance - 222) * 0.495)));
        bicycle(Math.max(222, Math.min(272, 257 - (distance - 232) * 0.345)), 6.983, 3);
        bicycle(Math.max(222, Math.min(268, 245 - (distance - 232) * 0.345)), 6.983, 4);
      }
    }
    if (!night) {
      conversations.forEach(([d, x], i) => {
        if (!visible(d)) return;
        adult(d - 0.62, x, -0.173, i * 2, "chat", time * 2.75 + i);
        adult(d + 0.62, x + 0.22, pi - 0.177, i * 2 + 1, "chat", time * 2.1 + i);
      });
      walks.forEach(([d, x, span], i) => {
        if (!visible(d)) return;
        const a = (time * 1.22) / span + i * 5.84;
        adult(
          d + span * Math.sin(a),
          x + 0.109 * Math.cos(a),
          Math.atan2(0.111 * Math.sin(a), Math.cos(a)),
          i + 8,
          "walk",
          span * (a + 0.25 * Math.sin(2 * a)) * 3.24,
        );
      });
      for (const d of [14, 48, 74]) {
        adult(d - 0.89, 5.2, 0, d, "tea", time);
        adult(d + 0.89, 5.2, pi, d + 1, "tea", time);
      }
      for (const [centre, x] of [
        [883, -12.4],
        [911, -12.4],
        [939, -12.4],
        [906, 12.7],
      ]) {
        const phase = 2.53 * time + centre;
        adult(centre + 8.84, x, pi, centre, "bat", phase, 0.115);
        adult(centre - 8.84, x, 0, centre + 1, "bowl", phase, 0.115);
      }
      adult(763, 5.8, -pi / 2, 20, "photo", time);
      adult(827, -5.33, -pi / 2, 11, "photo", time);
      // Adult family groups on the grass, with room for the running path.
      for (const d of [1194, 1262, 1303, 1361]) {
        adult(d, -5.03, -pi / 2, d, "photo", time);
        adult(d + 1, -5.15, -pi * 0.346, d + 1, "chat", time * 2);
        adult(d - 0.84, -5.27, -pi * 0.636, d + 2, "chat", time * 2.42);
      }
      for (const d of [1180, 1216, 1257, 1289, 1317, 1343, 1371]) {
        const k = time * 0.82 + d;
        adult(
          d + 3.62 * Math.sin(k),
          -9.15,
          Math.atan2(0.11 * Math.sin(k), Math.cos(k)),
          d,
          "jog",
          (k + 0.25 * Math.sin(2 * k)) * 8.96,
        );
      }
      // A duck and three ducklings follow one small circle clear of the moorings.
      if (visible(1197)) {
        for (let i = 0; i < 4; i++) {
          const a = time * 0.24 - i * 0.29;
          place(1197 + 3.9 * Math.sin(a), 10.8 + 3.9 * Math.cos(a), a, -0.81, i ? 0.63 : 1);
          put("globe", i ? mango : paper, 0, 0.1, 0, 0.52, 0.44, 0.94);
          put("globe", i ? mango : teal, 0, 0.38, -0.31, 0.37, 0.39, 0.37);
          put("globe", "#ff7220", 0, 0.36, -0.52, 0.19, 0.1, 0.22);
          for (const side of [-1, 1])
            put("block", "#b0efe5", side * 0.3, 0.027, 0.58, 0.07, 0.02, 0.83, 0, side * 0.41);
        }
      }
    }
    for (const m of batches) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      for (const attr of [m.instanceMatrix, m.instanceColor!]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, m.count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
  function dispose() {
    for (const m of batches) {
      scene.remove(m);
      m.dispose();
    }
  }
  return { draw, dispose };
}
