import * as T from "three";
import type { Kit } from "./chandigarh.js";
import { height, type JourneyState } from "./sector-sprint.js";
const ink = "#1a172a",
  teal = "#075466",
  gold = "#ffb50d",
  red = "#ff321e",
  bone = "#fff7d7";

export function figure({ piece }: Kit, zombie: boolean, gun = false) {
  const skin = zombie ? "#83df84" : "#b95d31",
    top = zombie ? "#6a359b" : gold;
  function pivot(p: T.Group, x: number, y: number, z: number) {
    const joint = new T.Group();
    joint.position.set(x, y, z);
    p.add(joint);
    return joint;
  }
  const root = new T.Group(),
    hips = pivot(root, 0, 0.9, 0),
    body = pivot(hips, 0, 0.02, 0);
  piece(hips, "globe", teal, 0, 0.035, 0, 0.47, 0.28, 0.37);
  piece(body, "globe", top, 0, 0.34, 0, 0.61, 0.77, 0.43);
  piece(body, "drum", ink, 0, 0.098, 0, 0.44, 0.094, 0.37);
  piece(body, "drum", skin, 0, 0.7, 0, 0.22, 0.28, 0.22);
  const head = pivot(body, 0, 0.898, -0.035);
  piece(head, "globe", skin, 0, 0, 0, 0.495, 0.56, 0.485);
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
    piece(head, "globe", ink, 0, 0.072, 0.051, 0.551, 0.53, 0.5);
    piece(head, "globe", ink, 0, 0.178, 0.248, 0.25, 0.26, 0.275);
    piece(head, "drum", gold, 0, 0.174, 0.355, 0.14, 0.12, 0.14).rotation.x =
      1.57;
    piece(head, "globe", ink, 0.03, 0.09, 0.48, 0.206, 0.26, 0.43).rotation.x =
      0.54;
    piece(body, "globe", red, 0, 0.65, 0, 0.6, 0.21, 0.54);
    piece(body, "block", teal, 0, 0.36, 0.205, 0.409, 0.49, 0.206);
    piece(body, "block", "#198487", 0, 0.434, 0.323, 0.385, 0.248, 0.055);
    piece(body, "block", gold, 0, 0.43, 0.37, 0.137, 0.137, 0.023).rotation.z =
      0.785;
    piece(body, "block", teal, 0, 0.43, 0.39, 0.08, 0.08, 0.02).rotation.z =
      0.785;
    for (const s of [-1, 1])
      piece(
        body,
        "block",
        "#d5833f",
        0.142 * s,
        0.222,
        0.326,
        0.035,
        0.11,
        0.035,
      );
  }
  const scarf = Array.from({ length: zombie ? 0 : 9 }, (_, i) =>
    piece(
      body,
      "block",
      i === 7 ? gold : red,
      0,
      0,
      0,
      0.18 - i * 0.008,
      0.054,
      0.19,
    ),
  );
  const legs: { thigh: T.Group; shin: T.Group; s: number }[] = [],
    arms: { upper: T.Group; arm: T.Group; s: number }[] = [];
  for (const s of [-1, 1]) {
    const thigh = pivot(hips, s * 0.126, 0.018, 0);
    piece(thigh, "globe", teal, 0, -0.2, 0, 0.239, 0.53, 0.277);
    const shin = pivot(thigh, 0, -0.41, 0);
    piece(shin, "taper", teal, 0, -0.19, 0, 0.196, 0.46, 0.218).rotation.x =
      Math.PI;
    piece(shin, "drum", zombie ? ink : bone, 0, -0.359, 0, 0.132, 0.169, 0.134);
    piece(
      shin,
      "globe",
      zombie ? ink : bone,
      0,
      -0.412,
      -0.055,
      0.2,
      0.169,
      0.342,
    );
    piece(
      shin,
      "block",
      zombie ? ink : red,
      0,
      -0.479,
      -0.047,
      0.175,
      0.048,
      0.316,
    );
    legs.push({ thigh, shin, s });
    const upper = pivot(body, s * 0.258, 0.539, 0);
    piece(upper, "globe", top, s * 0.044, -0.119, 0, 0.208, 0.405, 0.234);
    const arm = pivot(upper, s * 0.065, -0.32, 0);
    piece(arm, "globe", skin, 0, -0.154, 0, 0.136, 0.35, 0.132);
    piece(arm, "globe", zombie ? skin : ink, 0, -0.333, 0, 0.167, 0.195, 0.16);
    arms.push({ upper, arm, s });
  }
  if (gun) {
    piece(body, "block", ink, 0.309, 0.443, -0.55, 0.206, 0.21, 0.99);
    piece(
      body,
      "block",
      "#03ecff",
      0.31,
      0.523,
      -0.68,
      0.216,
      0.042,
      0.56,
      true,
    );
    piece(
      body,
      "drum",
      ink,
      0.31,
      0.447,
      -1.09,
      0.124,
      0.39,
      0.124,
    ).rotation.x = 1.57;
    piece(body, "block", teal, 0.31, 0.596, -0.4, 0.115, 0.113, 0.31);
    piece(body, "block", ink, 0.31, 0.28, -0.53, 0.145, 0.29, 0.15);
  }
  const helmet = piece(head, "globe", ink, 0, 0.203, 0, 0.646, 0.38, 0.62);
  helmet.visible = false;
  const shadow = piece(root, "drum", "#382936", 0, 0.029, 0, 0.78, 0.018, 1.06);
  shadow.castShadow = false;
  function pose(s: JourneyState, armored = false) {
    const running = s.phase === "running",
      air = height(s),
      slide = !zombie && s.slide > 0;
    const phase = s.distance * (zombie ? 0.93 : 1.64);
    const swing = running ? Math.sin(phase) : 0;
    helmet.visible = armored;
    hips.position.y = slide
      ? 0.33
      : 0.92 + (zombie ? 0 : air) + 0.066 * swing * swing;
    hips.rotation.y = 0.12 * swing;
    body.rotation.x = slide ? 0.95 : zombie ? -0.34 : -0.165;
    body.rotation.z = zombie ? 0.18 * swing : 0.24 * (s.x - s.lane);
    head.rotation.x = -body.rotation.x * 0.66;
    for (const { thigh, shin, s: side } of legs) {
      thigh.rotation.x = slide
        ? 1.28
        : air > 0.17 && !zombie
          ? 0.53 + 0.72 * side
          : 0.23 + side * swing * (zombie ? 0.45 : 0.86);
      shin.rotation.x = slide
        ? -0.38
        : -0.31 - (running ? 0.97 : 0) * Math.max(0, -side * Math.cos(phase));
    }
    for (const { upper, arm, s: side } of arms) {
      upper.rotation.x = zombie
        ? 1.51 + swing * side * 0.27
        : gun
          ? 0.97 + (s.shot > 0 ? 0.12 : 0)
          : slide
            ? -0.93
            : -0.4 - side * swing * 0.92;
      arm.rotation.x = zombie ? 0.27 : gun ? 0.85 : 1.16;
    }
    scarf.forEach((m, i) => {
      m.position.set(
        -0.18 - 0.068 * i + 0.06 * Math.sin(i * 0.55 - phase),
        0.68 - 0.027 * i + 0.04 * Math.sin(i * 0.77 - phase),
        0.19 + i * 0.11,
      );
      m.rotation.set(
        0.2 - 0.21 * Math.cos(i * 0.77 - phase),
        -0.55,
        0.36 * Math.cos(i * 0.55 - phase),
      );
    });
    shadow.scale.x = 0.8 - (zombie ? 0 : air * 0.17);
  }
  return { root, pose };
}
