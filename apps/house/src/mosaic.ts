import type * as T from "three";
import type { Kit } from "./chandigarh.js";

export function mosaicCourt(kit: Kit, g: T.Group, night: boolean) {
  const { prop, sign } = kit;
  const china = "#fff0cf",
    ink = "#292638",
    gold = "#ffc044";
  const glaze = ["#099e99", "#df4937", "#3157ab", "#e58620"];
  const stone = ["#ba784a", "#995b3f", "#d49a60", "#854937"];

  function dancer(x: number, y: number, z: number, i: number) {
    const skirt = glaze[i % 4],
      blouse = glaze[(i + 1) % 4];
    prop(g, "drum", ink, x, y + 0.07, z, 1.15, 0.14, 0.97);
    prop(g, "taper", skirt, x, y + 0.62, z, 1.15, 1, 0.94);
    prop(g, "taper", blouse, x, y + 1.31, z, 0.75, 0.55, 0.54).rotation.z = Math.PI;
    prop(g, "drum", gold, x, y + 1.08, z, 0.67, 0.12, 0.56);
    for (let j = -1; j <= 1; j++)
      prop(
        g,
        "block",
        j ? china : gold,
        x + j * 0.14,
        y + 1.33 + Math.abs(j) * 0.11,
        z + 0.21,
        0.12,
        0.13,
        0.07,
        night,
      ).rotation.z = 0.7;
    prop(g, "globe", china, x, y + 1.81, z, 0.58, 0.65, 0.54);
    prop(g, "globe", skirt, x, y + 2.04, z, 0.68, 0.32, 0.64).rotation.z = Math.sin(i) * 0.2;
    prop(g, "block", "#a42f27", x, y + 1.72, z + 0.24, 0.11, 0.04, 0.04);
    for (const s of [-1, 1]) {
      prop(g, "globe", ink, x + s * 0.105, y + 1.85, z + 0.22, 0.085, 0.1, 0.09);
      const lift = (i % 2 ? s : -s) * 0.13;
      prop(g, "block", blouse, x + s * 0.47, y + 1.49 + lift, z, 0.53, 0.2, 0.2).rotation.z = s * lift * 4;
      prop(g, "block", china, x + s * 0.69, y + 1.73 + lift * 2, z, 0.16, 0.56, 0.18).rotation.z = s * lift;
      prop(g, "drum", gold, x + s * 0.68, y + 1.85 + lift * 2, z, 0.24, 0.11, 0.24);
    }
    // Stagger the broken crockery around the flare of the skirt.
    for (let j = 0; j < 10; j++) {
      const a = (j - 4.5) * 0.28,
        row = j % 2;
      const tile = prop(
        g,
        "block",
        (j + i) % 3 ? china : gold,
        x + (0.51 - row * 0.1) * Math.sin(a),
        y + 0.36 + row * 0.38,
        z + (0.414 - row * 0.08) * Math.cos(a),
        0.19,
        0.22,
        0.08,
        night,
      );
      tile.rotation.set(-0.2, a, 0.67 + 0.31 * Math.sin(i + j), "YXZ");
    }
  }

  function peacock(x: number, y: number, s: number) {
    const blue = glaze[2];
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.52,
        dx = Math.sin(a),
        dy = Math.cos(a);
      prop(
        g,
        "globe",
        j % 2 ? "#18bdb1" : "#08706c",
        x + dx * 0.59,
        y + 0.7 + dy * 0.59,
        -1.96,
        0.56,
        1.29,
        0.29,
      ).rotation.z = -a;
      prop(g, "globe", gold, x + dx, y + 0.7 + dy, -1.84, 0.34, 0.36, 0.1);
      prop(g, "globe", blue, x + dx, y + 0.7 + dy, -1.8, 0.19, 0.22, 0.09);
    }
    prop(g, "taper", stone[1], x, y + 0.22, -1.59, 0.52, 0.44, 0.46);
    prop(g, "globe", blue, x, y + 0.61, -1.56, 0.9, 0.78, 0.63);
    prop(g, "globe", glaze[0], x - s * 0.12, y + 0.57, -1.31, 0.6, 0.39, 0.2);
    for (let j = -1; j <= 1; j++)
      prop(
        g,
        "block",
        j ? gold : china,
        x - s * 0.12 + j * 0.14,
        y + 0.57,
        -1.23,
        0.09,
        0.19,
        0.06,
        night,
      ).rotation.z = -s * 0.42;
    prop(g, "drum", blue, x + s * 0.29, y + 0.94, -1.4, 0.23, 0.73, 0.25).rotation.z = -s * 0.19;
    prop(g, "globe", blue, x + s * 0.4, y + 1.31, -1.38, 0.45, 0.41, 0.4);
    prop(g, "globe", china, x + s * 0.44, y + 1.36, -1.2, 0.11, 0.11, 0.08);
    prop(g, "taper", gold, x + s * 0.69, y + 1.27, -1.38, 0.16, 0.29, 0.13).rotation.z = -s * 1.7;
    for (let j = -1; j <= 1; j++)
      prop(
        g,
        "block",
        j ? china : gold,
        x + s * 0.35 + j * 0.09,
        y + 1.57,
        -1.38,
        0.06,
        0.22,
        0.06,
        night,
      ).rotation.z = -j * 0.42;
  }

  prop(g, "block", stone[1], 0, 0.13, -0.75, 17.8, 0.26, 4.4);
  for (const s of [-1, 1]) {
    for (let tier = 0; tier < 2; tier++) {
      const y = tier ? 2.81 : 0.78,
        z = tier ? -1.75 : 0.38;
      prop(g, "block", stone[tier], s * 5.57, y / 2 - 0.08, z, 6.38, y - 0.16, 2.12);
      prop(g, "block", "#edbb80", s * 5.57, y - 0.08, z, 6.5, 0.16, 2.2);
      for (let j = 0; j < 13; j++) {
        const tile = prop(
          g,
          "block",
          j % 3 ? china : glaze[tier],
          s * (2.68 + j * 0.48),
          y - 0.34,
          z + 1.07,
          0.32,
          0.22,
          0.09,
        );
        tile.rotation.z = Math.sin(j * 5) * 0.46;
      }
    }
    for (let j = 0; j < 3; j++) dancer(s * (3.54 + j * 2), 0.78, 0.48, j + (s > 0 ? 1 : 0));
    dancer(s * 5.54, 2.81, -1.63, s > 0 ? 4 : 3);
    peacock(s * 3.45, 2.81, -s);
    peacock(s * 7.57, 2.81, -s);

    for (let j = 0; j < 4; j++)
      prop(g, "block", stone[j], s * 2.18, 0.54 + j * 0.56, -0.48, 1 + (j % 2) * 0.1, 0.56, 1.28);
    prop(g, "drum", ink, s * 0.6, 2.52, -0.48, 0.06, 3.18, 0.06);
  }
  // An empty Teej swing hangs in the stone arch.
  prop(g, "block", glaze[1], 0, 0.94, -0.48, 1.5, 0.14, 0.51);
  for (let j = -6; j <= 6; j++) {
    const a = (j * Math.PI) / 13,
      x = 2.18 * Math.sin(a),
      y = 2.5 + 2.18 * Math.cos(a);
    prop(g, "block", stone[(j + 6) % 4], x, y, -0.48, 0.67, 1.04, j % 2 ? 1.32 : 1.29).rotation.z = -a;
    prop(g, "block", china, x, y, 0.18, 0.21, 0.31, 0.07, night).rotation.z = 0.65 - a;
  }
  prop(g, "block", stone[3], 0, 4.97, 0.26, 5.48, 1.19, 0.25);
  sign(g, "ROCK GARDEN", 0, 4.97, 0.4, 5.31, 1.04, "#713126", china);
}
