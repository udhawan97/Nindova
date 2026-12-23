import * as T from "three";
import type { Kit } from "./chandigarh.js";
import type { Boost } from "./sector-sprint.js";

// A small steel thali tilted into the chase camera. A single vertex-coloured
// mesh carries all the hand-shaped bread, including the open tops of the puris.
export function dish(kit: Kit, boost: Boost): T.Group {
  const plate = new T.Group();
  const { prop: piece } = kit;
  const positions: number[] = [],
    colors: number[] = [];
  const circle = Math.PI * 2;
  function bread(
    x: number,
    z: number,
    width: number,
    depth: number,
    profile: [radius: number, height: number, color: string][],
  ) {
    const count = 18;
    let previous: T.Vector3[] = [];
    for (const [radius, y, color] of profile) {
      const ring = Array.from({ length: count }, (_, i) => {
        const a = (circle * i) / count;
        const r =
          radius *
          (1 +
            0.04 * Math.cos(5 * a + 9 * x) +
            0.018 * Math.sin(3 * a + 13 * z));
        return new T.Vector3(
          x + width * r * Math.cos(a),
          y,
          z + depth * r * Math.sin(a),
        );
      });
      if (previous.length) {
        const tint = new T.Color(color);
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          const light = 1.28 + 0.24 * Math.sin(i * 13.6 + y * 30);
          for (const v of [
            previous[i],
            ring[i],
            ring[j],
            previous[i],
            ring[j],
            previous[j],
          ]) {
            positions.push(v.x, v.y, v.z);
            // Preserve the golden crust under the cool blue night lighting.
            colors.push(
              tint.r * light * 1.4,
              tint.g * light,
              tint.b * light * 0.82,
            );
          }
        }
      }
      previous = ring;
    }
  }
  function rim(x: number, y: number, z: number, size: number, color: string) {
    piece(plate, "hoop", color, x, y, z, size, size, size, true).rotation.x =
      Math.PI / 2;
  }
  function garnish(x: number, y: number, z: number) {
    for (let i = 0; i < 3; i++) {
      const a = (i * circle) / 3 + x * 4;
      piece(
        plate,
        "globe",
        i === 0 ? "#98e139" : "#37b93e",
        x + 0.043 * Math.sin(a),
        y + i * 0.008,
        z + 0.043 * Math.cos(a),
        0.069,
        0.044,
        0.125,
        true,
      ).rotation.y = a;
    }
  }
  function bowl(x: number, z: number, width: number, sauce: string) {
    piece(
      plate,
      "taper",
      "#c1d4e3",
      x,
      0.137,
      z,
      width,
      0.21,
      width,
    ).rotation.z = Math.PI;
    piece(
      plate,
      "drum",
      sauce,
      x,
      0.249,
      z,
      width * 0.96,
      0.018,
      width * 0.96,
      true,
    );
    rim(x, 0.257, z, width, "#f1ffff");
  }
  const enamel = { spring: "#058973", guard: "#b53524", pulse: "#7235c7" }[
    boost
  ];
  piece(plate, "drum", "#516176", 0, -0.043, 0, 1.41, 0.08, 1.41, true);
  piece(plate, "drum", "#dbebf4", 0, 0.012, 0, 1.42, 0.039, 1.42, true);
  rim(0, 0.016, 0, 1.38, "#ffffff");
  rim(0, 0.033, 0, 1.28, enamel);
  if (boost === "spring") {
    // Two inflated bhature, chickpeas in masala, red onion rings and coriander.
    for (const [x, z, h] of [
      [-0.29, -0.112, 0.335],
      [0.19, -0.177, 0.449],
    ]) {
      bread(x, z, 0.334, 0.473, [
        [0, 0.035, "#884119"],
        [0.85, 0.062, "#bc5614"],
        [1, h * 0.41, "#ee9320"],
        [0.95, h * 0.64, "#ffb232"],
        [0.78, h * 0.83, "#f89a18"],
        [0.55, h * 0.94, "#ffd984"],
        [0.3, h, "#ffbc49"],
        [0, h * 1.03, "#ffe399"],
      ]);
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4 + h * 4,
          r = i % 2 ? 0.55 : 0.78;
        const spot = piece(
          plate,
          "globe",
          i % 3 ? "#cb640d" : "#fff2a5",
          x + 0.334 * r * Math.cos(a),
          h * (i % 2 ? 0.94 : 0.83),
          z + 0.473 * r * Math.sin(a),
          0.06 + (i % 4) * 0.016,
          0.038,
          0.059,
        );
        spot.rotation.setFromQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            new T.Vector3(r * Math.cos(a), 1, r * Math.sin(a)).normalize(),
          ),
        );
      }
    }
    bowl(0.213, 0.331, 0.6, "#943714");
    for (let i = 0; i < 17; i++) {
      const r = 0.053 * Math.sqrt(i),
        a = i * 2.4;
      piece(
        plate,
        "globe",
        ["#ffbd42", "#ec7616", "#ffd86b"][i % 3],
        0.215 + r * Math.cos(a),
        0.272,
        0.325 + r * Math.sin(a),
        0.105,
        0.092,
        0.101,
        i % 2 === 0,
      );
    }
    garnish(0.17, 0.329, 0.35);
    rim(-0.231, 0.142, 0.431, 0.326, "#ae3c7c");
    rim(-0.231, 0.144, 0.431, 0.278, "#ffacdd");
    rim(-0.331, 0.192, 0.394, 0.248, "#d1518e");
    garnish(-0.405, 0.192, 0.413);
  } else if (boost === "guard") {
    // Flaky paratha layers, toasted spots, a melting pat of butter and chilli.
    for (let i = 0; i < 3; i++) {
      const y = 0.033 + i * 0.098;
      bread((i - 1) * 0.024, -0.024, 0.576, 0.562, [
        [0, y, "#8f3c16"],
        [0.94, y, "#843317"],
        [1, y + 0.037, "#bf5613"],
        [0.997, y + 0.071, "#ffac32"],
        [0.93, y + 0.092, "#ce6810"],
        [0.68, y + 0.11, "#ed911b"],
        [0, y + 0.118, "#ffc35a"],
      ]);
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 0.215 + (0.25 * ((i * 11) % 26)) / 26;
      piece(
        plate,
        "globe",
        i % 3 ? "#963e16" : "#cc6614",
        r * Math.cos(a),
        0.365 - r * 0.066,
        r * Math.sin(a) - 0.024,
        0.08 + (i % 4) * 0.021,
        0.024,
        0.075,
        true,
      ).rotation.y = a;
    }
    piece(
      plate,
      "globe",
      "#ffdc3a",
      0,
      0.352,
      -0.025,
      0.48,
      0.039,
      0.372,
      true,
    );
    piece(
      plate,
      "block",
      "#f9aa12",
      0,
      0.412,
      -0.05,
      0.315,
      0.122,
      0.28,
      true,
    ).rotation.y = 0.34;
    piece(
      plate,
      "block",
      "#fff79a",
      0,
      0.444,
      -0.05,
      0.321,
      0.092,
      0.286,
      true,
    ).rotation.y = 0.34;
    garnish(-0.214, 0.388, 0.096);
    garnish(0.3, 0.364, -0.175);
    piece(
      plate,
      "globe",
      "#eb251c",
      0.145,
      0.378,
      0.254,
      0.385,
      0.086,
      0.092,
      true,
    ).rotation.y = 0.36;
    piece(
      plate,
      "drum",
      "#169039",
      0.349,
      0.377,
      0.175,
      0.043,
      0.134,
      0.043,
      true,
    ).rotation.z = 1.1;
  } else {
    // Five hollow crisp shells with potato, chutney and sev around mint water.
    for (let i = 0; i < 5; i++) {
      const a = (i * circle) / 5,
        x = 0.417 * Math.sin(a),
        z = 0.417 * Math.cos(a);
      bread(x, z, 0.231, 0.23, [
        [0, 0.031, "#a4410a"],
        [0.69, 0.056, "#c6700c"],
        [1, 0.187, "#f79819"],
        [0.946, 0.287, "#ffbf35"],
        [0.73, 0.354, "#ffdd68"],
        [0.565, 0.362, "#ffae11"],
        [0.55, 0.298, "#9a3612"],
        [0, 0.295, "#732509"],
      ]);
      piece(
        plate,
        "globe",
        "#ffe78a",
        x - 0.055 * Math.cos(a),
        0.331,
        z + 0.055 * Math.sin(a),
        0.133,
        0.119,
        0.131,
        true,
      );
      piece(
        plate,
        "globe",
        i % 2 ? "#ef87c2" : "#f24030",
        x + 0.045 * Math.sin(a),
        0.33,
        z + 0.045 * Math.cos(a),
        0.093,
        0.091,
        0.081,
        true,
      );
      garnish(x + 0.042 * Math.cos(a), 0.368, z - 0.042 * Math.sin(a));
      for (let j = 0; j < 3; j++) {
        piece(
          plate,
          "block",
          "#ffce25",
          x - 0.033 * j,
          0.39,
          z + 0.048 * j - 0.04,
          0.123,
          0.02,
          0.02,
          true,
        ).rotation.y = i + j * 0.6;
      }
    }
    bowl(0, 0, 0.376, "#34832b");
    garnish(0.014, 0.293, 0.026);
  }
  kit.surface(plate, positions, colors);
  plate.rotation.x = 0.765;
  plate.position.y = -0.09;
  const group = new T.Group();
  group.add(plate);
  return kit.batch(group);
}
