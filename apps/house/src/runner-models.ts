import * as T from "three";
import type { Kit } from "./chandigarh.js";
import { defaultStyle, kits, type RunnerStyle } from "./runner-styles.js";
import {
  currentBeat,
  height,
  RECOIL,
  type JourneyState,
} from "./sector-sprint.js";
const ink = "#1a172a",
  teal = "#075466",
  bone = "#fff7d7";

const { lerp, smoothstep } = T.MathUtils;

export function figure(
  { piece, prop, batch }: Kit,
  zombie: boolean,
  gun = false,
  style: RunnerStyle = defaultStyle,
) {
  const { person, kit } = style;
  const {
    top: jersey,
    scarf: accent,
    pack,
    trim,
  } = zombie ? kits.amaltas : kits[kit];
  const gurpreet = !zombie && person === "gurpreet",
    harjit = !zombie && person === "harjit",
    tracksuit = !zombie && person !== "gurpreet";
  const skin = zombie
      ? "#83df84"
      : gurpreet
        ? "#b95d31"
        : harjit
          ? "#b96e48"
          : "#9a4f32",
    top = zombie ? "#6a359b" : harjit ? pack : jersey;
  function pivot(p: T.Group, x: number, y: number, z: number) {
    const joint = new T.Group();
    joint.position.set(x, y, z);
    p.add(joint);
    return joint;
  }
  const root = new T.Group(),
    hips = pivot(root, 0, 0.9, 0),
    body = pivot(hips, 0, 0.02, 0);
  piece(hips, "globe", pack, 0, 0.035, 0, 0.47, 0.28, 0.37);
  piece(body, "globe", top, 0, 0.34, 0, tracksuit ? 0.67 : 0.61, 0.77, 0.43);
  piece(body, "drum", ink, 0, 0.098, 0, 0.44, 0.094, 0.37);
  piece(body, "drum", skin, 0, 0.7, 0, 0.22, 0.28, 0.22);
  const head = pivot(body, 0, 0.898, -0.035);
  piece(head, "globe", skin, 0, 0, 0, 0.495, 0.56, 0.485);
  let ponytail: T.Group | undefined;
  if (zombie) {
    piece(head, "block", ink, 0, -0.084, -0.221, 0.25, 0.096, 0.06);
    for (const side of [-1, 1]) {
      piece(
        head,
        "block",
        "#ff3741",
        side * 0.104,
        0.044,
        -0.236,
        0.11,
        0.074,
        0.044,
        true,
      );
      piece(
        head,
        "block",
        bone,
        side * 0.082,
        -0.078,
        -0.254,
        0.04,
        0.061,
        0.022,
      );
    }
    piece(
      body,
      "block",
      "#b7fe55",
      0,
      0.34,
      -0.212,
      0.15,
      0.15,
      0.046,
      true,
    ).rotation.z = 0.785;
  } else {
    // Batch each set of fixed details in local space before attaching it to its joint.
    const face = new T.Group(),
      clothes = new T.Group();
    const beard = harjit ? "#c9d2dc" : ink;
    prop(face, "globe", skin, 0, -0.055, -0.216, 0.065, 0.087, 0.097);
    for (const s of [-1, 1]) {
      prop(face, "globe", skin, s * 0.221, -0.048, 0, 0.088, 0.127, 0.09);
      prop(face, "globe", ink, s * 0.092, -0.008, -0.204, 0.058, 0.078, 0.044);
      prop(
        face,
        "globe",
        bone,
        s * 0.092 - 0.005,
        0.002,
        -0.223,
        0.018,
        0.02,
        0.015,
      );
      prop(
        face,
        "block",
        beard,
        s * 0.093,
        0.051,
        -0.195,
        0.088,
        0.02,
        0.022,
      ).rotation.set(0, -s * 0.38, -s * 0.14);
      if (gurpreet) {
        prop(
          face,
          "globe",
          "#ffda56",
          s * 0.232,
          -0.096,
          -0.026,
          0.054,
          0.054,
          0.054,
        );
        prop(
          face,
          "globe",
          "#752232",
          s * 0.027,
          -0.119,
          -0.197,
          0.079,
          0.022,
          0.039,
        ).rotation.z = s * 0.36;
      } else {
        prop(
          face,
          "globe",
          beard,
          s * 0.159,
          -0.147,
          -0.078,
          0.126,
          0.26,
          0.182,
        ).rotation.z = s * 0.44;
        prop(
          face,
          "globe",
          harjit ? "#fff5e4" : "#362231",
          s * 0.057,
          -0.116,
          -0.213,
          0.157,
          0.064,
          0.072,
        ).rotation.z = -s * 0.3;
      }
    }
    if (gurpreet) {
      prop(face, "globe", ink, 0, 0.072, 0.051, 0.551, 0.53, 0.5);
      prop(
        face,
        "globe",
        ink,
        -0.075,
        0.164,
        -0.138,
        0.363,
        0.139,
        0.15,
      ).rotation.z = 0.36;
      prop(face, "globe", ink, 0, 0.178, 0.248, 0.25, 0.26, 0.275);
      prop(face, "drum", jersey, 0, 0.174, 0.355, 0.14, 0.12, 0.14).rotation.x =
        Math.PI / 2;
      ponytail = pivot(head, 0, 0.174, 0.355);
      piece(ponytail, "globe", ink, 0, 0, 0.155, 0.206, 0.26, 0.43);
      prop(clothes, "globe", accent, 0, 0.65, 0, 0.6, 0.21, 0.54);
      prop(clothes, "block", pack, 0, 0.36, 0.205, 0.409, 0.49, 0.206);
      prop(clothes, "block", trim, 0, 0.434, 0.323, 0.385, 0.248, 0.055);
      prop(
        clothes,
        "block",
        jersey,
        0,
        0.43,
        0.37,
        0.137,
        0.137,
        0.023,
      ).rotation.z = 0.785;
      prop(clothes, "block", pack, 0, 0.43, 0.39, 0.08, 0.08, 0.02).rotation.z =
        0.785;
      for (const s of [-1, 1]) {
        prop(
          clothes,
          "block",
          "#d5833f",
          0.142 * s,
          0.222,
          0.326,
          0.035,
          0.11,
          0.035,
        );
        prop(
          clothes,
          "block",
          pack,
          0.173 * s,
          0.431,
          -0.134,
          0.054,
          0.363,
          0.077,
        ).rotation.z = s * 0.16;
      }
    } else {
      prop(
        face,
        "globe",
        beard,
        0,
        harjit ? -0.249 : -0.203,
        -0.112,
        0.369,
        harjit ? 0.363 : 0.208,
        0.273,
      );
      prop(clothes, "drum", trim, 0, 0.632, 0, 0.36, 0.126, 0.305);
      if (harjit) {
        const fold =
          "#" + new T.Color(accent).multiplyScalar(0.58).getHexString();
        prop(face, "globe", accent, 0, 0.192, 0.012, 0.603, 0.402, 0.594);
        prop(
          face,
          "block",
          pack,
          0,
          0.148,
          -0.267,
          0.09,
          0.09,
          0.055,
        ).rotation.z = 0.785;
        for (let i = 0; i < 3; i++) {
          const wrap = i === 1 ? fold : accent;
          prop(
            face,
            "globe",
            wrap,
            0,
            0.028 + i * 0.068,
            0.117,
            0.542 + i * 0.019,
            0.156,
            0.363 + i * 0.021,
          );
          for (const s of [-1, 1])
            prop(
              face,
              "globe",
              wrap,
              s * (0.128 - i * 0.006),
              0.112 + i * 0.065,
              0,
              0.373 - i * 0.011,
              0.158,
              0.592 - i * 0.01,
            ).rotation.set(0.22, s * 0.378, s * 0.304);
        }
        for (const s of [-1, 1])
          prop(
            clothes,
            "block",
            jersey,
            s * 0.133,
            0.487,
            0,
            0.302,
            0.065,
            0.376,
          ).rotation.z = s * 0.39;
        prop(clothes, "block", bone, 0, 0.361, -0.167, 0.021, 0.466, 0.081);
      } else {
        prop(face, "globe", ink, 0, 0.075, 0.05, 0.516, 0.411, 0.439);
        prop(
          face,
          "globe",
          ink,
          0.014,
          0.207,
          -0.037,
          0.53,
          0.253,
          0.46,
        ).rotation.z = -0.21;
        prop(face, "drum", accent, 0, 0.126, 0.013, 0.527, 0.09, 0.514);
        prop(face, "drum", bone, 0, 0.138, 0.013, 0.53, 0.019, 0.519);
        prop(clothes, "drum", pack, 0, 0.417, 0, 0.648, 0.162, 0.425);
        prop(clothes, "drum", bone, 0, 0.476, 0, 0.656, 0.031, 0.433);
        prop(
          clothes,
          "block",
          ink,
          0,
          0.379,
          0,
          0.082,
          0.593,
          0.447,
        ).rotation.z = 0.69;
        prop(
          clothes,
          "block",
          trim,
          0.064,
          0.315,
          0.259,
          0.405,
          0.196,
          0.144,
        ).rotation.z = 0.49;
        prop(
          clothes,
          "block",
          accent,
          0.048,
          0.346,
          0.332,
          0.343,
          0.029,
          0.018,
        ).rotation.z = 0.49;
      }
    }
    head.add(batch(face));
    body.add(batch(clothes));
  }
  const neck = pivot(body, -0.16, 0.68, 0.19);
  const scarf = Array.from({ length: gurpreet ? 9 : 0 }, (_, i) =>
    piece(
      neck,
      "block",
      i === 7 ? jersey : accent,
      0,
      0,
      0,
      0.18 - i * 0.008,
      0.054,
      0.19,
    ),
  );
  const legs: { thigh: T.Group; shin: T.Group; foot: T.Group; s: number }[] =
      [],
    arms: { upper: T.Group; arm: T.Group; s: number }[] = [];
  for (const s of [-1, 1]) {
    const thigh = pivot(hips, s * 0.126, 0.018, 0);
    piece(thigh, "globe", pack, 0, -0.2, 0, 0.239, 0.53, 0.277);
    const shin = pivot(thigh, 0, -0.41, 0);
    piece(shin, "taper", pack, 0, -0.19, 0, 0.196, 0.46, 0.218).rotation.x =
      Math.PI;
    piece(shin, "drum", zombie ? ink : bone, 0, -0.359, 0, 0.132, 0.169, 0.134);
    const foot = pivot(shin, 0, -0.41, 0);
    piece(foot, "globe", zombie ? ink : bone, 0, 0, -0.055, 0.2, 0.169, 0.342);
    piece(
      foot,
      "block",
      zombie ? ink : accent,
      0,
      -0.069,
      -0.047,
      0.175,
      0.048,
      0.316,
    );
    legs.push({ thigh, shin, foot, s });
    const upper = pivot(body, s * 0.258, 0.539, 0);
    piece(
      upper,
      "globe",
      top,
      s * 0.044,
      zombie ? -0.119 : -0.132,
      0,
      0.208,
      zombie ? 0.405 : 0.468,
      0.234,
    );
    const arm = pivot(upper, gun ? 0 : s * 0.065, -0.33, 0);
    if (tracksuit) {
      piece(
        upper,
        "drum",
        harjit ? jersey : pack,
        s * 0.044,
        -0.132,
        0,
        0.207,
        0.078,
        0.228,
      );
      piece(arm, "globe", trim, 0, -0.142, 0, 0.185, 0.39, 0.179);
      piece(
        arm,
        "drum",
        harjit ? jersey : bone,
        0,
        -0.262,
        0,
        0.156,
        0.052,
        0.148,
      );
    } else piece(arm, "globe", skin, 0, -0.154, 0, 0.136, 0.35, 0.132);
    piece(arm, "globe", zombie ? skin : ink, 0, -0.333, 0, 0.167, 0.195, 0.16);
    arms.push({ upper, arm, s });
  }
  const rifle = gun ? pivot(body, 0.33, 0.44, -0.265) : undefined;
  const muzzle = rifle && pivot(rifle, 0, 0, -1.02);
  if (rifle) {
    piece(rifle, "block", ink, 0, 0, -0.285, 0.206, 0.21, 0.99);
    piece(rifle, "block", "#03ecff", 0, 0.08, -0.415, 0.216, 0.042, 0.56, true);
    piece(rifle, "drum", ink, 0, 0, -0.825, 0.124, 0.39, 0.124).rotation.x =
      Math.PI / 2;
    piece(
      rifle,
      "drum",
      "#03ecff",
      0,
      0,
      -0.9,
      0.142,
      0.098,
      0.142,
      true,
    ).rotation.x = Math.PI / 2;
    piece(rifle, "block", teal, 0, 0.15, -0.135, 0.115, 0.113, 0.31);
    piece(rifle, "block", ink, 0, -0.157, -0.032, 0.145, 0.29, 0.15);
  }
  const helmet = piece(head, "globe", ink, 0, 0.203, 0, 0.646, 0.38, 0.62);
  helmet.visible = false;
  // Both translucent layers share palette materials across all figures.
  function shadow(color: string, opacity: number, y: number) {
    const disc = piece(root, "drum", color, 0, y, 0, 1, 0.003, 1, true);
    Object.assign(disc.material, {
      transparent: true,
      depthWrite: false,
      opacity,
    });
    return disc;
  }
  const contact = shadow("#231a31", 0.23, 0.036);
  const shade = shadow("#241b30", 0.13, 0.029);
  let duck = 0,
    landing = 0,
    lastJump = 0,
    lead = 1,
    trail = 0,
    lift = 0;
  function pose(s: JourneyState, armored = false, dt = 0, bank = 0) {
    const running = s.phase === "running";
    // Footfalls follow the same distance as the two-beat audio cadence.
    const phase = zombie
      ? s.time * 4.1 + root.id
      : (s.distance * Math.PI) / 2.1;
    const swing = running ? Math.sin(phase) : 0;
    const contactPhase = running ? Math.cos(phase) : 1;
    const jump = zombie ? 0 : s.jump;
    const sliding = !zombie && s.slide > 0;
    if (jump > lastJump) lead = swing < 0 ? 1 : -1;
    if (!dt) {
      duck = Number(sliding);
      landing = 0;
      trail = bank;
      lift = zombie ? 0 : height(s);
    } else if (!zombie) {
      // A late slide still has to clear the front edge of the overhead sign.
      const beat = currentBeat(s);
      const underBar =
        sliding && beat?.kind === "slide" && beat.at - s.distance < 1.3;
      duck = underBar
        ? 1
        : T.MathUtils.clamp(duck + dt * (sliding ? 1 / 106 : -1 / 170), 0, 1);
      landing =
        lastJump && !jump && !sliding ? 1 : Math.max(0, landing - dt / 175);
      trail += (bank - trail) * (1 - Math.exp(-dt / 86));
      lift = underBar ? 0 : Math.max(height(s), lift - dt * 0.014);
    }
    lastJump = jump;
    const slide = smoothstep(duck, 0, 1);
    const air = smoothstep(lift, 0, 0.83);
    const sink = Math.sin(landing * Math.PI);
    const stride = (1 - slide) * (1 - air);
    const bob = running ? swing * swing : 0;
    const recoil = rifle ? s.shot / RECOIL : 0;
    const lean = bank * (1 - 0.78 * slide);
    const pitch = zombie
      ? -0.28 + 0.09 * swing
      : lerp(-0.19 - 0.1 * sink + 0.12 * air, 1.04, slide);
    const twist = -swing * (gun ? 0.06 : 0.13) * stride;
    helmet.visible = armored;
    hips.position.y = zombie
      ? 0.86 + 0.03 * bob
      : lift +
        lerp(
          (running ? 0.81 + 0.114 * bob : 0.89) - 0.085 * sink,
          0.245,
          slide,
        );
    hips.rotation.y = twist;
    body.rotation.set(
      pitch,
      -1.85 * twist - 0.1 * lean,
      zombie ? 0.16 * swing : -0.29 * lean,
    );
    head.rotation.set(
      -pitch * 0.72,
      0.72 * twist - 0.05 * lean,
      zombie ? 0.25 * contactPhase : 0.14 * lean,
    );
    if (rifle) {
      rifle.position.z = -0.265 + 0.061 * recoil;
      rifle.rotation.x = -pitch + 0.131 * recoil;
    }
    for (let i = 0; i < legs.length; i++) {
      const { thigh, shin, foot, s: side } = legs[i];
      const reach = -side * swing;
      const recovery = running
        ? Math.max(0, (0.64 - side * contactPhase) / 1.64)
        : 0;
      const front = side === lead;
      const footPitch = zombie
        ? 0
        : lerp(
            lerp(-recovery * (0.67 - 0.41 * reach), front ? -0.09 : -0.75, air),
            side > 0 ? 0.32 : 0.06,
            slide,
          );
      const toeRise = Math.sin(footPitch) * (footPitch > 0 ? 0.11 : -0.205);
      const forward = zombie
        ? reach * 0.13
        : lerp(
            lerp(reach * 0.668, front ? 0.45 : -0.495, air),
            side > 0 ? 0.795 : 0.53,
            slide,
          );
      const heel = zombie
        ? 0.084 * recovery
        : lerp(
            recovery * (0.36 * recovery + 0.145 * (1 - reach)),
            front ? 0.4 : 0.23,
            air,
          ) *
          (1 - slide);
      // Two equal links meet the ankle. Ease into full extension to avoid a locked knee.
      const drop = Math.max(
        0.21 * (1 - slide),
        hips.position.y + 0.018 - lift - 0.102 - Math.max(toeRise, heel),
      );
      const span = Math.hypot(forward, drop);
      const length =
        span < 0.765 ? span : 0.815 - 0.05 * Math.exp((0.765 - span) * 20);
      const bend = Math.acos(length / 0.82);
      thigh.rotation.x = Math.atan2(forward, drop) + bend;
      shin.rotation.x = -2 * bend;
      foot.rotation.x = footPitch - thigh.rotation.x - shin.rotation.x;
      const { upper, arm } = arms[i];
      if (rifle) {
        // The left palm supports the barrel while the right follows the trigger.
        const y = side > 0 ? -0.157 : -0.08;
        const z = side > 0 ? -0.032 : -0.138;
        const cos = Math.cos(rifle.rotation.x),
          sin = Math.sin(rifle.rotation.x);
        const dx = rifle.position.x - (side > 0 ? 0 : 0.103) - upper.position.x;
        const dy = upper.position.y - rifle.position.y - y * cos + z * sin;
        const dz = -rifle.position.z - y * sin - z * cos;
        const elbow = Math.acos(Math.min(1, Math.hypot(dx, dy, dz) / 0.663));
        upper.rotation.set(
          Math.atan2(Math.hypot(dx, dz), dy) - elbow,
          -Math.atan2(dx, dz),
          0,
          "YXZ",
        );
        arm.rotation.x = 2 * elbow;
      } else {
        upper.rotation.x = zombie
          ? 1.64 + 0.29 * reach
          : lerp(
              lerp(-0.36 - 0.92 * reach, front ? -1.05 : 0.59, air),
              -2.42,
              slide,
            );
        upper.rotation.z =
          side * (zombie ? 0.21 : 0.1 + 0.23 * air + 0.18 * slide);
        arm.rotation.x = zombie
          ? 0.32 + 0.19 * reach
          : 1.24 + 0.12 * reach * stride;
      }
    }
    if (ponytail) {
      ponytail.rotation.set(
        0.43 +
          0.24 * Math.cos(phase * 2 - 0.65) * stride +
          0.24 * (1 - 2 * jump) * air,
        -0.43 * trail + 0.15 * swing,
        0,
      );
      neck.rotation.x = -pitch;
      for (let i = 0; i < scarf.length; i++) {
        const m = scarf[i],
          wave = i * 0.67 - s.time * 12;
        m.position.set(
          -i * (0.058 + 0.037 * trail) + i * 0.007 * Math.sin(wave),
          i * (-0.018 + 0.029 * air * (1 - 2 * jump) + 0.008 * Math.sin(wave)),
          i * 0.121,
        );
        m.rotation.set(
          -0.065 * i * Math.cos(wave),
          -0.46 - 0.23 * trail,
          0.34 * Math.cos(wave),
        );
      }
    }
    const size = 1 - lift * 0.21;
    contact.scale.set(0.57 * size, 0.003, (0.85 + slide * 0.55) * size);
    shade.scale.set(0.845 * size, 0.003, (1.25 + slide * 0.69) * size);
  }
  return { root, pose, muzzle };
}
