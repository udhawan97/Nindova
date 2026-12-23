import * as T from "three";
import { locate, type Kit } from "./chandigarh.js";

const ivory = "#fff2cf",
  iron = "#243a48",
  turf = "#5fa33e",
  blue = "#185184";
const marigold = "#ffb423",
  brick = "#ae5237",
  jade = "#206649";
type Flank = (d: number, x: number, yaw?: number) => T.Group;

// S.A.S. Nagar, Sector 63. The street gives a cutaway view of the near
// boundary so that the pitch and curved stands read from the chase camera.
function stadium({ prop: piece, sign }: Kit, flank: Flank, night: boolean) {
  const field = flank(906, 7.5);
  for (let i = 0; i < 17; i++) {
    const z = (i - 8) * 3.8;
    const w = Math.sqrt(33 * 33 - z * z);
    piece(
      field,
      "block",
      i % 2 ? turf : "#71b749",
      w / 2,
      0.052,
      z,
      w,
      0.066,
      3.8,
    );
  }
  function wicket(g: T.Group, x: number, z: number) {
    for (const side of [-1, 0, 1])
      piece(g, "drum", ivory, x + side * 0.112, 0.477, z, 0.047, 0.742, 0.047);
    for (const side of [-1, 1])
      piece(
        g,
        "block",
        "#ff714a",
        x + side * 0.056,
        0.863,
        z,
        0.112,
        0.04,
        0.036,
      );
  }
  function pitch(g: T.Group, x: number) {
    piece(g, "block", "#cdad6e", x, 0.094, 0, 3.05, 0.018, 22.5);
    for (const side of [-1, 1]) {
      wicket(g, x, side * 10.06);
      piece(g, "block", ivory, x, 0.108, side * 10.06, 2.64, 0.01, 0.075);
      piece(g, "block", ivory, x, 0.108, side * 8.84, 3.6, 0.01, 0.075);
      for (const edge of [-1, 1])
        piece(
          g,
          "block",
          ivory,
          x + edge * 1.32,
          0.108,
          side * 10,
          0.07,
          0.01,
          2.35,
        );
    }
  }
  pitch(field, 5.2);
  // Short, closely spaced lighting masts are characteristic of this ground.
  // Tilt each bank inward with the arc rather than using four tall corner poles.
  function floodlights(g: T.Group) {
    for (const side of [-1, 1])
      piece(g, "drum", iron, 43.1, 7.4, side * 0.62, 0.21, 14.8, 0.21);
    for (let i = 0; i < 9; i++)
      piece(
        g,
        "block",
        iron,
        43.1,
        0.79 + i * 1.56,
        0,
        0.12,
        0.11,
        2.02,
      ).rotation.x = (i % 2 ? 1 : -1) * 0.9;
    piece(g, "block", iron, 43, 14.6, 0, 0.42, 2.69, 5.54);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 6; j++)
        piece(
          g,
          "block",
          night ? "#b2fbff" : "#ede6cb",
          42.72,
          13.8 + i * 0.8,
          (j - 2.5) * 0.86,
          0.22,
          0.66,
          0.7,
          night,
        );
  }
  const step = Math.PI / 15;
  for (let n = -7; n <= 7; n++) {
    const angle = n * step;
    const g = flank(906, 7.5, angle);
    const length = (r: number) => 2 * r * Math.tan(step / 2);
    piece(g, "block", ivory, 30.2, 0.19, 0, 0.24, 0.21, length(30.2));
    piece(
      g,
      "block",
      n % 2 ? blue : "#168f9a",
      31,
      0.61,
      0,
      0.35,
      1.12,
      length(31),
    );
    for (let j = 0; j < 12; j++) {
      const radius = 32.4 + j * 0.81,
        h = 0.67 + j * 0.465;
      const seat =
        (n + Math.floor(j / 5)) % 2 ? "#eb742f" : n % 3 ? "#337bb8" : "#e4d786";
      piece(
        g,
        "block",
        "#c5bfb5",
        radius,
        h / 2,
        0,
        0.86,
        h,
        length(radius + 0.4),
      );
      for (let k = -4; k <= 4; k++) {
        if (!k && n % 3 === 0) continue;
        piece(
          g,
          "block",
          seat,
          radius + 0.09,
          h + 0.28,
          (k * length(radius)) / 10,
          0.43,
          0.56,
          0.61,
        );
      }
    }
    piece(g, "block", iron, 42, 6.38, 0, 0.16, 1.18, length(42));
    if (n % 2) floodlights(g);
    if (n >= 3 || n <= -5) {
      piece(g, "cast", ivory, 42.2, 5.8, 0, 0.44, 11.6, length(42));
      piece(
        g,
        "block",
        night ? "#ffdd91" : "#3b6e85",
        41.9,
        8.2,
        0,
        0.31,
        2.8,
        length(42),
        night,
      );
      piece(g, "block", ivory, 37, 11.2, 0, 12, 0.38, length(43)).rotation.z =
        -0.11;
      piece(g, "block", blue, 31, 11.82, 0, 0.26, 0.63, length(31));
      for (const side of [-1, 1])
        piece(
          g,
          "drum",
          iron,
          37.5,
          9.22,
          side * 3.14,
          0.17,
          9.43,
          0.17,
        ).rotation.z = 1.08;
    }
    if (n === 5)
      sign(
        g,
        "PAVILION END",
        30.81,
        11.82,
        0,
        6.34,
        0.83,
        blue,
        ivory,
        -Math.PI / 2,
      );
    if (n === -6)
      sign(
        g,
        "CITY END",
        42.49,
        10.29,
        0,
        7.86,
        1.23,
        blue,
        ivory,
        Math.PI / 2,
      );
  }
  // A venue board with no live scores, sponsors or competition branding.
  const board = flank(932, 18, -0.32);
  for (const side of [-1, 1])
    piece(board, "block", iron, 6 * side, 4, 0, 0.48, 8, 0.54);
  piece(board, "block", iron, 0, 9, 0, 16.4, 4.28, 0.64);
  sign(board, "I. S. BINDRA STADIUM", 0, 9.67, 0.34, 16, 2.44, blue, ivory);
  sign(
    board,
    "PUNJAB CRICKET ASSOCIATION",
    0,
    7.82,
    0.34,
    16,
    1.24,
    iron,
    ivory,
  );

  // Practice wickets with side netting and backstops.
  for (const d of [883, 911, 939]) {
    const g = flank(d, -12.4);
    piece(g, "block", turf, 0, 0.054, 0, 9, 0.06, 28);
    pitch(g, 0);
    if (d === 939)
      sign(g, "I. S. BINDRA STADIUM", 0, 3.51, 13.56, 6.34, 1.28, blue, ivory);
    if (d === 911)
      sign(g, "PHASE 9   ·   MOHALI", 0, 3.51, 13.56, 6.34, 1.28, blue, ivory);
    for (const side of [-1, 1]) {
      for (let i = -3; i <= 3; i++)
        piece(g, "drum", iron, side * 3.2, 2.2, i * 4.5, 0.079, 4.4, 0.079);
      for (let i = 0; i < 6; i++)
        piece(
          g,
          "block",
          "#286862",
          side * 3.2,
          0.42 + i * 0.69,
          0,
          0.033,
          0.035,
          27,
        );
      for (let i = -6; i <= 6; i++)
        piece(g, "block", iron, i * 0.53, 2.2, side * 13.5, 0.036, 4.4, 0.036);
      for (let i = 0; i < 9; i++)
        piece(
          g,
          "block",
          "#558a6e",
          0,
          0.21 + i * 0.51,
          side * 13.5,
          6.4,
          0.031,
          0.033,
        );
    }
  }
  // The far entrance is on the outside of the bend, visible between the trees.
  const gate = flank(972, -17.45, 0.76);
  piece(gate, "cast", ivory, 0, 4.4, 0, 23, 1.74, 5);
  for (let i = -3; i <= 3; i++) {
    piece(gate, "block", blue, i * 3.55, 1.8, 1.9, 0.52, 3.6, 0.58);
    piece(gate, "block", "#487987", i * 3.55, 1.8, -1.48, 3.48, 3.6, 0.41);
    if (i !== 3)
      piece(
        gate,
        "block",
        "#ffbc59",
        i * 3.55 + 1.78,
        3.49,
        1.66,
        2.04,
        0.11,
        0.43,
        night,
      );
  }
  sign(
    gate,
    "SECTOR 63   ·   S.A.S. NAGAR",
    0,
    4.4,
    2.52,
    17,
    1.58,
    blue,
    ivory,
  );
}

function pinjore({ prop: piece, sign }: Kit, flank: Flank, night: boolean) {
  // A pair of long reflecting channels, like the vista from Rang Mahal to
  // Sheesh Mahal. The water descends along the route in shallow cascades.
  for (const side of [-1, 1]) {
    for (let n = 0; n < 12; n++) {
      const g = flank(1009 + n * 8, side * 8);
      const y = 0.3 + (6 - Math.floor(n / 2)) * 0.17;
      piece(g, "block", brick, side * 6, y / 2, 0, 12, y, 8);
      piece(g, "block", turf, side * 6, y + 0.012, 0, 12, 0.064, 8);
      piece(
        g,
        "block",
        night ? "#176c91" : "#35b4be",
        side * 4.8,
        y + 0.06,
        0,
        3.7,
        0.068,
        8,
      );
      for (const x of [2.85, 6.75])
        piece(g, "block", ivory, side * x, y + 0.11, 0, 0.18, 0.21, 8);
      if (n % 2)
        piece(
          g,
          "block",
          "#a4eff6",
          side * 4.8,
          y,
          -4,
          3.72,
          0.22,
          0.12,
          night,
        );
      for (const z of [-2, 2]) {
        piece(g, "drum", ivory, side * 4.8, y + 0.16, z, 0.44, 0.16, 0.44);
        const jet = n % 3 === 0 ? 1.76 : 1.14;
        piece(
          g,
          "taper",
          "#aceff5",
          side * 4.8,
          y + 0.28 + jet / 2,
          z,
          0.17,
          jet,
          0.17,
          true,
        );
        for (const dir of [-1, 1])
          piece(
            g,
            "block",
            "#bff9ee",
            side * 4.8 + dir * 0.76,
            y + 0.11,
            z,
            0.8,
            0.022,
            0.09,
            true,
          );
      }
      for (const x of [1.2, 8.3]) {
        piece(g, "block", jade, side * x, y + 0.34, 0, 1.22, 0.6, 7.52);
        for (let j = -3; j <= 3; j++)
          piece(
            g,
            "globe",
            j % 2 ? "#ffb12d" : "#dd382d",
            side * x,
            y + 0.73,
            j,
            0.78,
            0.38,
            0.71,
          );
      }
      if (n % 2 === 0) {
        // Tall palms alternating with darker columnar cypresses.
        piece(
          g,
          "taper",
          "#7a5738",
          side * 7.6,
          y + 3.78,
          -1,
          0.44,
          7.57,
          0.44,
        );
        for (let j = 0; j < 8; j++) {
          const angle = (j * Math.PI) / 4;
          const leaf = piece(
            g,
            "globe",
            j % 2 ? "#458133" : "#639533",
            side * 7.6 + Math.sin(angle) * 1.43,
            y + 7.4,
            -1 + Math.cos(angle) * 1.43,
            0.95,
            0.43,
            3.47,
          );
          leaf.rotation.set(0.28, angle, 0, "YXZ");
        }
      } else
        piece(g, "taper", "#185739", side * 7.6, y + 2.4, 0, 1.51, 4.8, 1.51);
    }
  }
  function pavilion(g: T.Group, light: boolean) {
    const wall = light ? "#fff2d7" : "#b7573e",
      trim = light ? "#dfbc8d" : "#f6c897";
    piece(g, "block", wall, 0, 4, -2.4, 22, 8, 5.5);
    piece(
      g,
      "block",
      night ? "#e9964f" : "#503534",
      0,
      4.55,
      0.42,
      21.6,
      5.46,
      0.16,
      night,
    );
    for (let i = -3; i <= 3; i++) {
      const x = i * 3;
      piece(g, "drum", wall, x - 1.51, 4.4, 1.51, 0.33, 5.32, 0.33);
      piece(g, "block", trim, x - 1.51, 2.15, 1.51, 0.59, 0.89, 0.63);
      for (let j = -4; j <= 4; j++) {
        const h = 7.8 - j * j * 0.073 - (j % 2 ? 0.14 : 0);
        piece(
          g,
          "block",
          wall,
          x + j * 0.335,
          (h + 8.3) / 2,
          1.5,
          0.36,
          8.3 - h,
          0.41,
        );
        piece(
          g,
          "block",
          trim,
          x + j * 0.335,
          h,
          1.5,
          0.48,
          0.18,
          0.5,
        ).rotation.z = -j * 0.136;
      }
    }
    piece(g, "drum", wall, 10.51, 4.4, 1.51, 0.33, 5.32, 0.33);
    piece(g, "block", wall, 0, 1.02, 1.6, 23.8, 2.04, 4.86);
    piece(g, "block", wall, 0, 8.33, -1, 23, 0.56, 7);
    piece(g, "block", trim, 0, 8.56, -1, 23.3, 0.19, 7.21);
    for (const x of [-9, 9]) {
      for (const s of [-1, 1])
        piece(g, "drum", wall, x + s * 1.06, 9.66, 0, 0.23, 2.04, 0.23);
      piece(g, "block", wall, x, 10.79, 0, 3.69, 0.25, 3.69);
      piece(g, "globe", wall, x, 10.92, 0, 3.18, 2.72, 3.18);
      piece(g, "taper", marigold, x, 12.52, 0, 0.23, 1.1, 0.23, night);
    }
    // Curved central roof with short golden finials.
    piece(g, "block", wall, 0, 9.52, 0, 7, 1.87, 3.92);
    for (let i = -6; i <= 6; i++)
      piece(
        g,
        "block",
        wall,
        i * 0.6,
        11.61 - i * i * 0.037,
        0,
        0.7,
        0.48,
        4.63,
      ).rotation.z = -i * 0.11;
    for (const x of [-2.2, 0, 2.2])
      piece(
        g,
        "taper",
        marigold,
        x,
        11.99 - x * x * 0.1,
        0,
        0.21,
        1.1,
        0.21,
        night,
      );
  }
  pavilion(flank(1044, -21, 1.36), false);
  pavilion(flank(1095, 20, -0.24), true);
  const marker = flank(1034, 9.97, -0.46);
  piece(marker, "block", brick, 0, 2.07, 0, 5.2, 4.14, 0.72);
  sign(marker, "PINJORE", 0, 3.53, 0.39, 4.96, 1.06, "#7c392b", ivory);
  sign(marker, "YADAVINDRA GARDEN", 0, 2.57, 0.39, 4.96, 0.8, "#7c392b", ivory);
}

function cactusGarden(
  { prop: piece, sign }: Kit,
  flank: Flank,
  night: boolean,
) {
  // Sector 5 is a second, urban stop in Panchkula, distinct from Pinjore.
  // Glazed growing houses sit behind rockeries of columnar cacti and aloes.
  for (const d of [1114, 1132, 1147]) {
    const g = flank(d, 18, -1.25);
    const glass = night ? "#518884" : "#649b9f";
    piece(g, "block", glass, 0, 2.03, -1.4, 12, 4.06, 7.8, night);
    piece(g, "block", ivory, 0, 0.33, -1.38, 12.26, 0.66, 8.13);
    for (let j = -4; j <= 4; j++)
      piece(g, "block", iron, j * 1.47, 2.1, 2.53, 0.096, 4.2, 0.098);
    for (const side of [-1, 1]) {
      piece(
        g,
        "block",
        glass,
        0,
        4.99,
        -1.4 + side * 2,
        12.37,
        0.125,
        4.64,
        night,
      ).rotation.x = side * 0.45;
      for (let j = -4; j <= 4; j++)
        piece(
          g,
          "block",
          ivory,
          j * 1.47,
          4.99,
          -1.4 + side * 2,
          0.099,
          0.18,
          4.68,
        ).rotation.x = side * 0.45;
    }
    for (const y of [2.18, 4.03])
      piece(g, "block", ivory, 0, y, 2.58, 12.16, 0.1, 0.12);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const d = 1111 + i * 7.2,
        g = flank(d, side * 10.65);
      piece(g, "drum", "#ae7856", 0, 0.18, 0, 5.65, 0.36, 5.65);
      piece(g, "drum", "#d2b275", 0, 0.37, 0, 5.27, 0.1, 5.27);
      for (let n = 0; n < 8; n++)
        piece(
          g,
          "globe",
          n % 2 ? "#9d8368" : "#827569",
          Math.sin(n * 2.41) * 2.29,
          0.59,
          Math.cos(n * 2.41) * 2.29,
          0.96,
          0.98 - n * 0.06,
          0.96,
        );
      const h = 3.45 + (i % 3) * 0.66;
      piece(g, "drum", "#347f42", 0, h / 2 + 0.4, 0, 0.66, h, 0.66);
      piece(g, "globe", "#43864a", 0, h + 0.4, 0, 0.68, 0.72, 0.68);
      for (const s of [-1, 1]) {
        const y = h * (s > 0 ? 0.61 : 0.43);
        piece(g, "drum", jade, s * 0.54, y, 0, 0.46, 1.13, 0.46).rotation.z =
          Math.PI / 2;
        piece(g, "drum", jade, s * 1.05, y + 0.66, 0, 0.46, 1.67, 0.46);
        piece(g, "globe", "#f16855", s * 1.05, y + 1.55, 0, 0.32, 0.23, 0.34);
      }
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4;
        const leaf = piece(
          g,
          "taper",
          "#709e50",
          Math.sin(a) * 0.48,
          1,
          Math.cos(a) * 0.48 + 1.32,
          0.39,
          1.74,
          0.32,
        );
        leaf.rotation.set(0.43 + (j % 3) * 0.31, a, 0, "YXZ");
      }
    }
  const gate = flank(1127, 10.4, -0.47);
  for (const s of [-1, 1])
    piece(gate, "cast", ivory, 2.65 * s, 1.87, 0, 0.44, 3.74, 0.55);
  sign(gate, "CACTUS GARDEN", 0, 3.06, 0.28, 6.1, 1.29, jade, ivory);
  sign(gate, "SECTOR 5   ·   PANCHKULA", 0, 1.96, 0.28, 6.1, 0.84, iron, ivory);
}

export function detour(kit: Kit, night: boolean) {
  const blocks = new Map<number, T.Group>();
  function flank(d: number, x: number, yaw = 0) {
    const key = Math.floor(d / 48) * 48;
    if (!blocks.has(key)) blocks.set(key, new T.Group());
    const g = new T.Group();
    locate(g, d, x);
    g.rotation.y += yaw;
    blocks.get(key)!.add(g);
    return g;
  }
  stadium(kit, flank, night);
  pinjore(kit, flank, night);
  cactusGarden(kit, flank, night);
  return [...blocks].map(([d, g]) => ({ d, mesh: kit.batch(g) }));
}
