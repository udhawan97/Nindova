// Original set pieces. All coordinates are local to the ribbon of road.
// South faces the chase camera, +x is the runner's right.
import * as T from "three";
import { mosaicCourt } from "./mosaic.js";
import { LANE_WIDTH, PLACES, TURNS, type Beat } from "./sector-sprint.js";

const arc = 24,
  bend = 1.06;
export function road(d: number) {
  let x = 0,
    z = 0,
    yaw = 0,
    last = 0;
  for (const t of TURNS) {
    const start = t.at - 2;
    if (d <= start) break;
    x -= Math.sin(yaw) * (start - last);
    z -= Math.cos(yaw) * (start - last);
    const k = (-t.lane * bend) / arc,
      length = Math.min(arc, d - start);
    const end = yaw + length * k;
    x += (Math.cos(end) - Math.cos(yaw)) / k;
    z -= (Math.sin(end) - Math.sin(yaw)) / k;
    yaw = end;
    last = start + length;
  }
  return {
    x: x - Math.sin(yaw) * (d - last),
    z: z - Math.cos(yaw) * (d - last),
    yaw,
  };
}
export function locate(o: T.Object3D, d: number, x = 0, y = 0) {
  const p = road(d);
  o.position.set(p.x + x * Math.cos(p.yaw), y, p.z - x * Math.sin(p.yaw));
  o.rotation.y = p.yaw;
  return o;
}

// One locally generated, tileable board-marked formwork texture for the civic
// buildings. Fine grain reads up close, broad seams survive the chase camera.
function shuttering() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const data = ctx.createImageData(256, 256);
  let seed = 73;
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      seed = (seed * 16807) % 2147483647;
      const mark = y % 16 === 0 || x % 128 === 0;
      const tone = mark
        ? 178
        : 229 + 10 * Math.cos(Math.floor(y / 16) * 1.7) + (seed % 16);
      data.data.set([tone, tone, tone, 255], i);
    }
  ctx.putImageData(data, 0, 0);
  ctx.fillStyle = "#686460";
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.arc(32 + i * 64, 24 + j * 64, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

// Original silhouette of the rotating palm. A continuous profile reads as one
// piece of metal against the hills even when the monument is only a few pixels.
function openHand() {
  const outline = new T.Shape();
  outline.moveTo(-5.3, 2.75);
  outline.quadraticCurveTo(-3, 1.6, -2.3, 1.7);
  for (const [x, h] of [
    [-2.3, 3.95],
    [-1.2, 5.22],
    [-0.1, 5.89],
    [1, 4.97],
  ]) {
    outline.lineTo(x, h - 0.27);
    outline.quadraticCurveTo(x + 0.45, h + 0.19, x + 0.89, h - 0.2);
    outline.lineTo(x + 0.95, 2.95);
  }
  outline.lineTo(2.17, 2.0);
  outline.bezierCurveTo(2.95, 1.65, 3.9, 3.67, 5.63, 2.65);
  outline.lineTo(5.71, 2.39);
  outline.bezierCurveTo(3.54, 2.41, 3.3, -0.51, 0.13, -0.7);
  outline.quadraticCurveTo(-3.72, -1.1, -5.3, 2.75);
  return new T.ExtrudeGeometry(outline, {
    depth: 0.37,
    curveSegments: 5,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.07,
    bevelSegments: 1,
  });
}

export function palette() {
  const forms = {
    block: new T.BoxGeometry(),
    cast: new T.BoxGeometry(),
    hand: openHand(),
    pyramid: new T.ConeGeometry(0.705, 1, 4, 1, false, Math.PI / 4),
    globe: new T.DodecahedronGeometry(0.5, 0),
    drum: new T.CylinderGeometry(0.5, 0.5, 1, 14),
    taper: new T.CylinderGeometry(0.27, 0.5, 1, 8),
    hoop: new T.TorusGeometry(0.5, 0.035, 6, 32),
  };
  const paint = new T.MeshLambertMaterial({ flatShading: true });
  const bright = new T.MeshBasicMaterial();
  const concrete = new T.MeshLambertMaterial({
    flatShading: true,
    map: shuttering(),
  });
  const surfaces = new Set<T.BufferGeometry>();
  const paving = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  function surface(parent: T.Group, positions: number[], colors: number[]) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    surfaces.add(geometry);
    const mesh = new T.Mesh(geometry, paving);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  const ink = new Map<string, T.Material>();
  function piece(
    parent: T.Object3D,
    shape: keyof typeof forms,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    lit = false,
  ) {
    const k = [color, lit, shape === "cast"].join("|");
    if (!ink.has(k)) {
      const m = (lit ? bright : shape === "cast" ? concrete : paint).clone();
      m.color.set(color);
      ink.set(k, m);
    }
    const obj = new T.Mesh(forms[shape], ink.get(k));
    obj.position.set(x, y, z);
    obj.scale.set(w, h, l);
    obj.castShadow = !lit;
    obj.receiveShadow = !lit;
    parent.add(obj);
    return obj;
  }
  const signs = new Map<string, T.MeshBasicMaterial>();
  const panel = new T.PlaneGeometry();
  // Draw a second line only with scripts available on this device. Measuring
  // distinct consonants avoids mistaking a font's repeated missing-glyph box
  // for working Indic support. English directions remain on every board.
  const scripts = [
    {
      family:
        '"Kohinoor Gurmukhi", "Gurmukhi MN", "Noto Sans Gurmukhi", Raavi, "Nirmala UI", sans-serif',
      probe: "ਮਹਤਰ",
      sector: "ਸੈਕਟਰ",
      lake: "ਸੁਖਨਾ ਝੀਲ",
      city: "ਚੰਡੀਗੜ੍ਹ",
      tea: "ਚਾਹ",
      bread: "ਤੰਦੂਰ",
    },
    {
      family:
        '"Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", Mangal, "Nirmala UI", sans-serif',
      probe: "महतप",
      sector: "सेक्टर",
      lake: "सुखना झील",
      city: "चंडीगढ़",
      tea: "चाय",
      bread: "तंदूर",
    },
  ].filter(({ family, probe }) => {
    const sample = document.createElement("canvas").getContext("2d")!;
    sample.font = "bold 52px " + family;
    return new Set([...probe].map((c) => sample.measureText(c).width)).size > 1;
  });
  function sign(
    p: T.Object3D,
    label: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = "#16514d",
    fg = "#fff0c7",
    yaw = 0,
  ) {
    const key = [label, bg, fg, w / h].join("|");
    if (!signs.has(key)) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = Math.ceil((512 * h) / w);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, c.height);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 3;
      ctx.strokeRect(6, 6, 500, c.height - 12);
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const sector = /^SECTOR (\d+)$/.exec(label);
      const local = scripts
        .map((s) => ({
          family: s.family,
          text: sector
            ? s.sector + " " + sector[1]
            : label === "SUKHNA LAKE"
              ? s.lake
              : label === "CHANDIGARH"
                ? s.city
                : label === "CHAI • 08"
                  ? s.tea
                  : label === "TANDOOR"
                    ? s.bread
                    : "",
        }))
        .filter((s) => s.text);
      ctx.font =
        "bold " +
        Math.floor(c.height * (local.length ? 0.47 : 0.63)) +
        "px Arial, sans-serif";
      ctx.fillText(label, 256, c.height * (local.length ? 0.36 : 0.53), 464);
      local.forEach((line, i) => {
        ctx.font = "bold " + Math.floor(c.height * 0.26) + "px " + line.family;
        ctx.fillText(
          line.text,
          ((i + 0.5) * 512) / local.length,
          c.height * 0.76,
          456 / local.length,
        );
      });
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      signs.set(key, new T.MeshBasicMaterial({ map }));
    }
    const mesh = new T.Mesh(panel, signs.get(key));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    mesh.rotation.y = yaw;
    p.add(mesh);
  }
  // Retain only transforms for static scenery. Instantiating a complete scene
  // object for every leaf and railing adds work during a cold start.
  // Dynamic objects still use piece() above.
  type Prop = {
    parent: T.Object3D;
    shape: keyof typeof forms;
    color: string;
    lit: boolean;
    position: T.Vector3;
    rotation: T.Euler;
    scale: T.Vector3;
  };
  const scenery = new WeakMap<T.Object3D, Prop[]>();
  function prop(
    parent: T.Object3D,
    shape: keyof typeof forms,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    lit = false,
  ): Prop {
    const part = {
      parent,
      shape,
      color,
      lit,
      position: new T.Vector3(x, y, z),
      rotation: new T.Euler(),
      scale: new T.Vector3(w, h, l),
    };
    const list = scenery.get(parent);
    if (list) list.push(part);
    else scenery.set(parent, [part]);
    return part;
  }

  const transform = new T.Matrix4(),
    rotation = new T.Quaternion(),
    tint = new T.Color();
  function batch(root: T.Group) {
    root.updateMatrixWorld(true);
    const batches = new Map<string, Prop[]>();
    root.traverse((o) => {
      const parts = scenery.get(o);
      if (!parts) return;
      for (const part of parts) {
        const key = part.shape + (part.lit ? "-lit" : "");
        const list = batches.get(key);
        if (list) list.push(part);
        else batches.set(key, [part]);
      }
      scenery.delete(o);
    });
    for (const objects of batches.values()) {
      const { shape, lit } = objects[0];
      const mesh = new T.InstancedMesh(
        forms[shape],
        lit ? bright : shape === "cast" ? concrete : paint,
        objects.length,
      );
      mesh.castShadow = mesh.receiveShadow = !lit;
      objects.forEach((o, i) => {
        transform.compose(
          o.position,
          rotation.setFromEuler(o.rotation),
          o.scale,
        );
        transform.premultiply(o.parent.matrixWorld);
        mesh.setMatrixAt(i, transform);
        mesh.setColorAt(i, tint.set(o.color));
      });
      root.add(mesh);
    }
    // Keep only groups containing non-instanced geometry such as shop signs.
    for (const node of [...root.children]) {
      if (node instanceof T.Group && !node.children.length) root.remove(node);
    }
    return root;
  }
  function dispose() {
    for (const m of signs.values()) {
      m.map?.dispose();
      m.dispose();
    }
    for (const g of Object.values(forms)) g.dispose();
    for (const m of ink.values()) m.dispose();
    for (const g of surfaces) g.dispose();
    concrete.map?.dispose();
    concrete.dispose();
    paving.dispose();
    panel.dispose();
    paint.dispose();
    bright.dispose();
  }
  return { piece, prop, sign, batch, surface, dispose };
}
export type Kit = ReturnType<typeof palette>;
const cream = "#f7deaf",
  rose = "#ec5234",
  tar = "#253041",
  steel = "#476266",
  glass = "#245561",
  amber = "#ffbb21",
  jade = "#087668";

export const FOUNTAINS = [
  [448, -8.4],
  [474, 8.4],
  [495, -8.4],
] as const;

export function buildCity(kit: Kit, night: boolean) {
  const { prop: piece, sign } = kit;
  const chunks = new Map<number, T.Group>();
  function at(d: number, x = 0, angle = 0) {
    const key = Math.floor(d / 48) * 48;
    if (!chunks.has(key)) chunks.set(key, new T.Group());
    const g = new T.Group();
    locate(g, d, x);
    g.rotation.y += angle;
    chunks.get(key)!.add(g);
    return g;
  }
  const light = night ? "#ffd57a" : "#ffefbd";
  const wall = night ? "#adaec9" : "#d6caba",
    raw = night ? "#cdcfe4" : "#e5dfd4",
    joint = night ? "#41455e" : "#82796d";
  const strip = (g: T.Group, x: number, y: number, z: number, w: number) => {
    if (night) piece(g, "block", light, x, y, z, w, 0.075, 0.07, true);
  };
  const leaves = ["#286d3d", "#72a943", "#136446", "#94b93f", "#2b8744"];
  function tree(g: T.Group, i: number, amaltas = false) {
    const size = 1 + (i % 4) * 0.11;
    piece(g, "taper", "#794638", 0, 2.58, 0, 0.58, 5.36, 0.58);
    for (const s of [-1, 1]) {
      piece(
        g,
        "drum",
        "#804738",
        s * 0.62,
        4.1,
        0,
        0.24,
        2.4,
        0.24,
      ).rotation.z = -s * 0.59;
    }
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        r = j < 6 ? 1.5 * size : 0.2;
      const color =
        amaltas && j % 2 === 0
          ? j === 2
            ? "#f4ab13"
            : "#fdd944"
          : (i % 4 === 0 || i % 7 === 0) && j % 3 !== 0
            ? j % 2
              ? "#ff8b20"
              : "#e95220"
            : leaves[(i + j) % 5];
      piece(
        g,
        "globe",
        color,
        Math.sin(a) * r,
        5.59 + size * ((j % 3) * 0.52 + (j >= 6 ? 1 : 0)),
        Math.cos(a) * r,
        3.5 * size,
        2.5 * size,
        3.9 * size,
      ).rotation.y = a;
    }
    // Amaltas flower racemes hang below the canopy in late spring.
    if (amaltas)
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4,
          r = (1.7 + (j % 3) * 0.47) * size;
        const x = Math.sin(a) * r,
          z = Math.cos(a) * r;
        for (let k = 0; k < 3; k++) {
          const w = 0.51 - k * 0.145;
          piece(
            g,
            "globe",
            ["#ffbb1c", "#ffda29", "#ffe571"][k],
            x + 0.07 * k,
            5.04 + Math.cos(a * 2) * 0.33 - k * 0.38,
            z,
            w,
            0.81 - k * 0.11,
            w,
          );
        }
      }
    piece(g, "drum", "#e7dab5", 0, 0.65, 0, 0.57, 1.2, 0.57);
    piece(g, "drum", "#af5739", 0, 1.27, 0, 0.54, 0.17, 0.54);
    piece(g, "globe", "#13503c", 0, 0.16, 0, 2.12, 0.52, 2.02);
    piece(g, "globe", leaves[i % 5], 0.68, 0.36, 0.65, 1.34, 0.86, 1.12);
    piece(
      g,
      "globe",
      leaves[(i + 2) % 5],
      -0.48,
      0.31,
      -0.57,
      1.48,
      0.89,
      1.42,
    );
  }
  function lamp(g: T.Group, s: number) {
    piece(g, "drum", steel, 0, 2.35, 0, 0.115, 4.7, 0.115);
    piece(g, "block", steel, -s * 0.62, 4.73, 0, 1.39, 0.12, 0.14).rotation.z =
      -s * 0.17;
    piece(g, "block", light, -s * 1.32, 4.78, 0, 0.78, 0.1, 0.32, true);
    piece(g, "drum", tar, 0, 0.49, 0, 0.25, 0.98, 0.25);
  }
  const shopNames = [
    [
      "CHAI • 08",
      "COLD COFFEE",
      "KULFI",
      "LASSI",
      "BAKERY",
      "TANDOORI ROTI",
      "SWEET CORN SOUP",
      "INNER MARKET • 8C",
    ],
    [
      "SECTOR 9",
      "NIMBU SODA",
      "BAKERY",
      "JUICE BAR",
      "FLOWERS",
      "FABRICS",
      "PHARMACY",
      "KIRANA",
    ],
    ["STUDIO 10", "PRINTS", "ART SUPPLY", "GALLERY", "FRAMING", "BOOKSHOP"],
    [
      "BOOKS • 11",
      "CYCLE WORKS",
      "CANTEEN",
      "STATIONERY",
      "PHOTOCOPY",
      "BINDING",
    ],
    [
      "COFFEE",
      "PHULKARI",
      "HANDLOOMS",
      "SILKS",
      "TEXTILES",
      "COTTONS",
      "BANK",
      "MOJARI",
    ],
  ];
  function arcade(g: T.Group, n: number, district: number) {
    const plaza = district === 4;
    const deck = plaza ? "cast" : "block";
    const brick = plaza ? wall : n % 2 ? "#bb6648" : "#d48259";
    piece(g, deck, brick, 0, 3.7, -3.5, 13.97, 7.4, 5);
    piece(
      g,
      "block",
      night ? "#c37752" : glass,
      0,
      2.9,
      -0.95,
      13.9,
      5.75,
      0.1,
      night,
    );
    piece(g, "block", joint, 0, 0.12, -0.76, 13.94, 0.24, 0.3);
    for (let bay = -3; bay <= 3; bay++) {
      const x = bay * 1.94;
      const color = night ? "#fbcc7a" : bay % 2 ? "#467477" : "#345762";
      piece(g, "block", color, x, 1.38, -0.79, 1.83, 2.27, 0.11, night);
      piece(g, "block", steel, x - 0.93, 1.34, -0.74, 0.07, 2.63, 0.16);
      if (bay % 2 === 0)
        piece(
          g,
          "block",
          night ? jade : amber,
          x,
          0.91,
          -0.68,
          1.27,
          0.67,
          0.11,
        );
    }
    for (let j = 0; j <= (plaza ? 3 : 2); j++) {
      const y = 3.35 + j * 2.28;
      piece(g, deck, wall, 0, y, -0.7, 13.97, 0.36, 5.6);
      if (j === (plaza ? 3 : 2)) break;
      piece(g, "block", j === 0 ? glass : steel, 0, y + 1, -1, 14, 2.15, 2);
      for (let k = -6; k <= 6; k += 2) {
        // Recessed glazing and a bright leading edge keep the grid legible
        // even at grazing angles when seen head-on down the street.
        piece(g, "block", joint, k, y + 1.09, 0.59, 0.19, 2.18, 1.24);
        piece(
          g,
          "block",
          j % 2 ? brick : wall,
          k,
          y + 1.09,
          1.22,
          0.2,
          2.18,
          0.11,
        );
        if ((n + k) % 3 === 0)
          piece(
            g,
            "block",
            night ? light : "#699199",
            k + 0.81,
            y + 1.03,
            0.06,
            1.4,
            1.55,
            0.1,
            night,
          );
      }
    }
    for (let k = -6.7; k < 7; k += 3.35)
      piece(g, "block", wall, k, 1.7, 1.6, 0.42, 3.4, 0.56);
    for (const s of [-1, 1]) {
      const color = [rose, jade, "#325485", "#b34243"][
        (n + district + (s === 1 ? 2 : 0)) % 4
      ];
      sign(
        g,
        shopNames[district][
          (n * 2 + (s === 1 ? 1 : 0)) % shopNames[district].length
        ],
        s * 3.35,
        2.84,
        1.98,
        5.94,
        0.7,
        plaza ? "#374864" : color,
      );
      if (!plaza)
        for (let j = 0; j < 10; j++)
          piece(
            g,
            "block",
            j % 2 ? cream : color,
            s * 3.35 - 2.7 + j * 0.6,
            2.41,
            2.16,
            0.6,
            0.1,
            1.23,
          ).rotation.x = 0.24;
      piece(g, "block", light, s * 3.35, 2.54, 0.22, 4.2, 0.09, 0.13, true);
    }
  }
  // Market details draw on the traditional shop-cum-flat frontage. A striped
  // durrie and a clay oven distinguish 8C's food stall from the café terraces.
  function tandoor(g: T.Group) {
    for (let j = 0; j < 16; j++) {
      piece(
        g,
        "block",
        [rose, "#d37936", cream, "#9e3932"][j % 4],
        0,
        0.06,
        0.84 + j * 0.19,
        1.7,
        0.04,
        0.187,
      );
    }
    for (const side of [-1, 1])
      piece(g, "block", steel, side * 0.94, 1.24, -0.4, 0.075, 2.48, 0.075);
    piece(g, "block", rose, 0, 2.54, -0.39, 2.32, 0.24, 1.96).rotation.x = 0.11;
    sign(g, "TANDOOR", 0, 2.18, 0.6, 2.32, 0.79, "#74291e");
    piece(g, "taper", "#c67345", 0, 0.55, 0, 1.19, 1.08, 1.19);
    piece(g, "drum", "#552a23", 0, 1.08, 0, 0.71, 0.075, 0.71);
    piece(g, "drum", "#ff952e", 0, 1.13, 0, 0.48, 0.04, 0.48, true);
    for (let j = 0; j < 3; j++) {
      piece(g, "drum", steel, 0.76, 0.28, j * 0.33 - 0.31, 0.31, 0.54, 0.31);
      piece(g, "drum", cream, 0.76, 0.56, j * 0.33 - 0.31, 0.34, 0.06, 0.34);
    }
  }
  // Interpret the wide spreading crown and exposed roots of the old peepal
  // in Sector 9C's Kalibard park, rather than scaling up a street tree.
  function kalibard(g: T.Group) {
    piece(g, "block", "#6a9047", 1, 0.074, 0, 17, 0.105, 39);
    piece(g, "drum", "#cba070", 0, 0.14, 0, 14, 0.08, 14);
    piece(g, "drum", "#647d39", 0, 0.2, 0, 11.4, 0.08, 11.4);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        x = Math.sin(a),
        z = Math.cos(a);
      piece(
        g,
        "globe",
        "#70523d",
        1.69 * x,
        0.34,
        1.69 * z,
        0.74,
        0.66,
        4.3,
      ).rotation.y = a;
      const stem = piece(
        g,
        "taper",
        j % 2 ? "#70523d" : "#5b4439",
        1.38 * x,
        2.8,
        1.38 * z,
        0.99,
        6,
        1.07,
      );
      stem.rotation.set(0.48, a, 0, "YXZ");
      const bough = piece(
        g,
        "taper",
        "#614735",
        4.1 * x,
        5.68,
        4.1 * z,
        0.68,
        5,
        0.68,
      );
      bough.rotation.set(1.17, a, 0, "YXZ");
      piece(
        g,
        "globe",
        leaves[j % leaves.length],
        5.7 * x,
        7.5 + (j % 2),
        5.7 * z,
        7.25,
        4.53,
        6.81,
      );
      piece(
        g,
        "globe",
        leaves[(j + 2) % leaves.length],
        3 * x,
        9.5 + (j % 3),
        3 * z,
        6.51,
        4.96,
        6.21,
      );
    }
    // A low edge keeps the crown visible from the approach.
    for (let j = -16; j <= 16; j += 2) {
      piece(g, "block", joint, -7, 0.47, j, 0.14, 0.95, 0.14);
      if (j !== 16) piece(g, "block", steel, -7, 0.94, j + 1, 0.12, 0.11, 2);
    }
    piece(g, "cast", raw, -5.2, 0.65, 8, 4.52, 1.32, 0.48);
    sign(g, "HERITAGE PEEPAL • 9C", -5.2, 0.79, 8.26, 4.29, 0.82);
  }
  function architectureMuseum(g: T.Group) {
    // S. D. Sharma's offset concrete cubes and opposing pyramid roofs.
    for (const side of [-1, 1]) {
      const x = side * 4.55,
        z = side * 1.03;
      piece(g, "cast", raw, x, 3.82, z, 9.08, 7.61, 9.08);
      piece(g, "block", glass, x, 3.7, z + 4.59, 8.12, 6.38, 0.13);
      for (let i = -3; i <= 3; i++)
        piece(g, "block", wall, x + i * 1.34, 3.7, z + 4.71, 0.13, 6.38, 0.21);
      for (const i of [-1, 1])
        piece(g, "cast", wall, x + i * 3.9, 8.51, z + 3.8, 0.26, 2.12, 0.26);
      piece(g, "pyramid", raw, x, 10.4, z, 10.1, 3.6, 10.1).rotation.x =
        side < 0 ? Math.PI : 0;
      piece(g, "block", joint, x, 8.59, z, 10.1, 0.19, 10.1);
      strip(g, x, 8.45, z + 5.04, 9.88);
    }
    sign(g, "ARCHITECTURE MUSEUM", 0, 3.45, 6.02, 15.86, 1.64, tar);
    piece(g, "cast", wall, 0, 2.44, 5.77, 16.55, 0.32, 2.74);
    for (const side of [-1, 1])
      piece(g, "cast", wall, side * 7.6, 1.19, 6.28, 0.34, 2.38, 0.34);
  }
  function college(g: T.Group) {
    const brick = "#af5036";
    piece(g, "block", "#658749", 0, 0.063, 0, 36, 0.07, 18);
    piece(g, "block", brick, 0, 3.57, -3, 35.5, 7.14, 6.8);
    for (const y of [1.9, 5.1]) {
      for (let j = -7; j <= 7; j++) {
        piece(
          g,
          "block",
          night && j % 3 === 0 ? light : glass,
          j * 2.22,
          y,
          0.46,
          1.74,
          2.09,
          0.22,
          night && j % 3 === 0,
        );
        piece(g, "cast", raw, j * 2.22, y + 1.13, 0.74, 1.93, 0.13, 0.99);
      }
    }
    piece(g, "cast", wall, 0, 7.17, -2.93, 36, 0.36, 7.36);
    piece(g, "block", "#ddbd90", 0, 0.14, 4.15, 5.21, 0.1, 8.58);
    for (const s of [-1, 1]) {
      piece(g, "block", brick, s * 10.79, 0.84, 8, 12.36, 1.68, 0.74);
      piece(g, "block", cream, s * 10.79, 1.71, 8, 12.47, 0.13, 0.79);
      piece(g, "block", brick, s * 4.45, 2, 8, 0.88, 4, 1.2);
      for (let j = 0; j < 2; j++) {
        const x = s * (6 + j * 7.56);
        piece(g, "taper", "#946046", x, 3, 5, 0.57, 6, 0.57);
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          piece(
            g,
            "globe",
            leaves[k % 5],
            x + Math.sin(a) * 1.19,
            5.93,
            5 + Math.cos(a) * 1.19,
            0.91,
            0.47,
            3.07,
          ).rotation.set(0.19 + (k % 2) * 0.44, a, 0, "YXZ");
        }
      }
    }
    piece(g, "cast", raw, 0, 4.26, 8, 12.07, 1.28, 1.2);
    sign(g, "GOVT. COLLEGE • 11", 0, 4.26, 8.64, 11.86, 1.13, "#792c21");
  }
  function cycle(g: T.Group) {
    for (const s of [-1, 1]) {
      piece(g, "hoop", tar, s * 0.56, 0.38, 0, 0.69, 0.69, 0.7);
      piece(
        g,
        "block",
        rose,
        s * 0.31,
        0.58,
        0,
        0.055,
        0.69,
        0.055,
      ).rotation.z = s * 0.78;
    }
    piece(g, "block", tar, -0.1, 0.92, 0, 0.3, 0.095, 0.17);
    piece(g, "block", steel, 0.48, 0.75, 0, 0.05, 0.8, 0.05).rotation.z = 0.25;
    piece(g, "block", tar, 0.38, 1.14, 0, 0.07, 0.05, 0.58);
    piece(g, "block", rose, 0.19, 0.69, 0, 0.48, 0.052, 0.058).rotation.z =
      0.44;
  }
  function scooter(g: T.Group, color: string) {
    for (const side of [-1, 1]) {
      piece(g, "drum", tar, 0, 0.27, side * 0.58, 0.53, 0.16, 0.53).rotation.z =
        Math.PI / 2;
      piece(
        g,
        "drum",
        steel,
        0,
        0.27,
        side * 0.58,
        0.26,
        0.17,
        0.26,
      ).rotation.z = Math.PI / 2;
    }
    piece(g, "globe", color, 0, 0.61, 0.32, 0.72, 0.65, 1.12);
    piece(g, "block", color, 0, 0.43, -0.07, 0.49, 0.13, 1.04);
    piece(g, "block", tar, 0, 0.88, 0.32, 0.52, 0.1, 0.87);
    piece(g, "globe", color, 0, 0.79, -0.54, 0.62, 0.75, 0.27).rotation.x =
      0.18;
    piece(g, "drum", steel, 0, 1.15, -0.47, 0.12, 0.42, 0.12);
    piece(g, "block", tar, 0, 1.32, -0.47, 0.88, 0.08, 0.11);
    piece(g, "globe", cream, 0, 1.31, -0.53, 0.25, 0.21, 0.18, true);
    piece(g, "block", rose, 0, 0.67, 0.83, 0.23, 0.09, 0.09, true);
  }
  function fountain(g: T.Group) {
    // Leave the colonnade posts clear of the stone lip.
    piece(g, "drum", joint, 0, 0.24, 0, 5.13, 0.48, 5.13);
    piece(
      g,
      "drum",
      night ? "#ffab65" : steel,
      0,
      0.4,
      0,
      5.19,
      0.07,
      5.19,
      night,
    );
    piece(g, "drum", raw, 0, 0.52, 0, 5.36, 0.16, 5.36);
    piece(
      g,
      "drum",
      night ? "#453461" : "#138d9f",
      0,
      0.6,
      0,
      4.9,
      0.04,
      4.9,
      true,
    );
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        x = 2.16 * Math.sin(a),
        z = 2.16 * Math.cos(a);
      const glow = night ? (j % 2 ? "#ed6382" : "#fb9d57") : "#6cdeed";
      piece(g, "drum", glow, x, 0.624, z, 0.45, 0.015, 0.45, true);
      piece(
        g,
        "globe",
        night ? cream : "#daffff",
        x,
        0.64,
        z,
        0.28,
        0.13,
        0.28,
        true,
      );
    }
  }
  // The assembly is deliberately on the OUTSIDE of the bend. Its upturned
  // parasol fills the sky ahead and slides past the runner's right shoulder.
  function assembly(g: T.Group) {
    piece(g, "cast", raw, 0, 5.14, -3, 36, 10.28, 11.85);
    piece(g, "block", tar, 0, 4.95, 3, 35.6, 9.8, 0.22);
    for (let i = -16; i <= 16; i += 4) {
      piece(g, "cast", i % 8 === 0 ? raw : wall, i, 5.2, 5.4, 0.72, 10.4, 4.75);
      strip(g, i, 1.52, 7.82, 0.47);
    }
    // A recessed, enamel-colour entrance and a bridge to the second chamber.
    piece(g, "block", "#a62920", 2, 3.61, 3.21, 3.17, 7.22, 0.14);
    piece(g, "block", amber, 1.3, 2.91, 3.32, 1.22, 5.8, 0.15);
    piece(g, "block", jade, 2.85, 5.64, 3.32, 0.65, 1.76, 0.15);
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      piece(
        g,
        "cast",
        raw,
        0,
        10.52 + 3.63 * t * t,
        2 + 9 * t,
        37,
        0.61,
        1.06,
      ).rotation.x = -0.68 * t;
    }
    piece(g, "block", joint, 0, 14.04, 11.5, 37, 0.39, 0.15);
    strip(g, 0, 13.83, 11.51, 36.75);
    // Continuous faceted, sloping hyperboloid rather than overlapping discs.
    const vertices: number[] = [],
      colors: number[] = [];
    const ring = (i: number, v: number) => {
      const a = (i * Math.PI) / 10,
        r = 3.95 + 4.4 * (v - 0.66) ** 2;
      return [
        -6 + Math.cos(a) * r,
        10 + v * 10.45 - 1.75 * v * Math.cos(a),
        -2 + Math.sin(a) * r,
      ];
    };
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < 8; j++) {
        const a = ring(i, j / 8),
          b = ring(i + 1, j / 8),
          c = ring(i, (j + 1) / 8),
          e = ring(i + 1, (j + 1) / 8);
        vertices.push(...a, ...c, ...b, ...b, ...c, ...e);
        const shade = new T.Color(
          j === 7 ? joint : i % 2 ? raw : wall,
        ).toArray();
        for (let k = 0; k < 6; k++) colors.push(...shade);
      }
    }
    kit.surface(g, vertices, colors);
    piece(g, "pyramid", raw, 8, 13.59, -1.8, 9, 7.15, 9);
    piece(g, "cast", wall, 1, 14.67, -1, 9, 0.58, 1.42);
    piece(g, "cast", wall, 4, 12.4, -1, 1.95, 5.12, 1.94);
    piece(g, "block", steel, -6, 20.65, -2, 9.56, 0.4, 8.61).rotation.z =
      -0.411;
  }
  function highCourt(g: T.Group) {
    piece(g, "cast", raw, 0, 5, -2, 38, 10, 8);
    piece(g, "block", tar, 0, 4.9, 2, 37, 9.8, 0.2);
    // Unequal bays, split sun screens and an open three-pier entrance.
    for (let j = 0; j < 8; j++) {
      const x = j * 3.2 - 5;
      piece(g, "block", wall, x, 5, 3, 0.33, 10, 2.31);
      piece(
        g,
        "block",
        wall,
        x + 1.6,
        j % 2 ? 5 : 7.5,
        3,
        0.29,
        j % 2 ? 9.9 : 4.82,
        1.88,
      );
      for (const y of [2.4, 4.9, 7.4, 9.9]) {
        piece(g, "block", wall, x + 1.6, y, 3, 3.16, 0.26, 2.4);
        if (night && (j + y) % 3 < 1) strip(g, x + 0.8, y - 0.25, 2.25, 1.27);
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = -13.8 + j * 3.15;
      piece(
        g,
        "block",
        [jade, "#e94821", amber][j],
        x,
        6.25,
        5,
        1.94,
        12.5,
        5.5,
      );
      strip(g, x, 1.14, 7.85, 1.32);
    }
    for (const x of [-18.8, 18.8]) piece(g, "cast", raw, x, 6, 0, 0.62, 12, 16);
    for (let i = 0; i < 11; i++) {
      // Folded vaults between the inhabited volume and the shading roof.
      const x = -17.5 + 3.5 * i;
      for (const side of [-1, 1])
        piece(
          g,
          "block",
          wall,
          x + side * 0.865,
          11.72,
          0,
          1.95,
          0.49,
          16.08,
        ).rotation.z = -side * 0.46;
      piece(g, "cast", raw, x, 12.81, 0, 3.49, 1.12, 16.25);
    }
    piece(g, "block", joint, 0, 13.4, 0, 39, 0.19, 16.4);
    strip(g, 0, 12.21, 8.14, 38.4);
  }
  function secretariat(g: T.Group) {
    piece(g, "cast", wall, 0, 8.6, -2.45, 52, 17.2, 6);
    piece(g, "block", glass, 0, 8.62, 0.52, 51.66, 16.9, 0.24);
    for (let j = 0; j < 9; j++) {
      const y = 0.52 + 2.08 * j;
      for (const side of [-1, 1]) {
        piece(g, "block", raw, side * 17.27, y, 2, 17.4, 0.32, 3.1);
        for (let i = 0; i < 8; i++)
          if ((i + j * 3) % 5 === 0)
            piece(
              g,
              "block",
              night ? light : joint,
              side * (9.83 + i * 2.09),
              y + 0.93,
              0.67,
              1.84,
              1.38,
              0.08,
              night,
            );
      }
      if (j % 2 === 0) piece(g, "cast", raw, 0, y, 2.61, 17.32, 0.41, 4.32);
    }
    for (let i = -12; i <= 12; i++) {
      if (Math.abs(i) < 4 && i % 2) continue;
      const portico = Math.abs(i) < 5;
      piece(
        g,
        "block",
        joint,
        i * 2.16,
        8.66,
        portico ? 2.65 : 1.24,
        0.25,
        17.27,
        portico ? 4.2 : 1.46,
      );
      piece(
        g,
        "block",
        raw,
        i * 2.16,
        8.66,
        portico ? 4.75 : 1.98,
        0.29,
        17.27,
        0.11,
      );
    }
    piece(g, "cast", raw, -19, 9, 4.18, 3.36, 18, 2.31);
    piece(g, "cast", raw, 16, 18, -0.5, 12, 2.22, 3.01);
    piece(g, "cast", raw, -10, 18.66, -0.5, 7, 3.85, 4.41);
  }
  function hand(g: T.Group) {
    for (let j = 0; j < 3; j++)
      piece(g, "cast", wall, 0, 0.27 + 0.53 * j, 0, 7 - j * 1.5, 0.53, 5.8 - j);
    piece(g, "drum", steel, 0, 5.36, 0, 0.48, 7.64, 0.48);
    piece(g, "drum", joint, 0, 9.13, 0, 0.91, 0.4, 0.91);
    piece(
      g,
      "hand",
      night ? "#eda45b" : "#a3522e",
      0,
      9.94,
      0,
      1.11,
      1.11,
      1.11,
    );
    strip(g, 0, 1.42, 1.96, 3.67);
  }
  // Joined, bank-free strips share their exact edge vertices at bends.
  // Off-road paving stops inside the tightest radius so the fans never invert.
  const lakeStart = 1155;
  const roadColour = new T.Color();
  // Keep this hot loop outside the full city builder. WebKit can crash
  // compiling the combined function on the second run in the same tab.
  for (let start = -48; start < lakeStart + 300; start += 48) addRoadBlock(start);
  function addRoadBlock(start: number) {
    const vertices: number[] = [],
      colors: number[] = [];
    for (let d = start; d < start + 48; d += 2) {
      const from = road(d - 1),
        to = road(d + 1);
      const town = d < 410 || (d >= 856 && d < lakeStart),
        lake = d >= lakeStart,
        plaza = !town && !lake;
      // Emit the two triangles directly. Reuse edge directions across every
      // strip at this station and avoid allocating per-vertex scratch arrays.
      const fx = Math.cos(from.yaw),
        fz = -Math.sin(from.yaw);
      const tx = Math.cos(to.yaw),
        tz = -Math.sin(to.yaw);
      function ribbon(
        x1: number,
        x2: number,
        y1: number,
        y2: number,
        color: string,
      ) {
        const ax = from.x + x1 * fx,
          az = from.z + x1 * fz,
          bx = from.x + x2 * fx,
          bz = from.z + x2 * fz;
        const cx = to.x + x1 * tx,
          cz = to.z + x1 * tz,
          ex = to.x + x2 * tx,
          ez = to.z + x2 * tz;
        vertices.push(ax, y1, az, bx, y2, bz, cx, y1, cz);
        vertices.push(cx, y1, cz, bx, y2, bz, ex, y2, ez);
        const { r, g, b } = roadColour.set(color);
        for (let i = 0; i < 6; i++) colors.push(r, g, b);
      }
      const paving = lake
        ? "#bd8f75"
        : plaza
          ? d % 4
            ? "#cdbba2"
            : "#c2af98"
          : night
            ? "#364663"
            : "#65616a";
      ribbon(-3.7, 3.7, 0, 0, paving);
      const g = at(d);
      for (const side of [-1, 1]) {
        const x = side * 3.7;
        const edgeColor = town ? (d % 4 ? cream : tar) : wall;
        ribbon(x, x, 0, 0.16, edgeColor);
        ribbon(x, side * 4, 0.16, 0.16, edgeColor);
        ribbon(side * 4, side * 4, 0.16, -0.91, edgeColor);
        if (!lake || side < 0) {
          ribbon(
            side * 4,
            side * 19,
            0.013,
            0.013,
            plaza ? "#c4b49f" : lake ? "#65884d" : "#be967c",
          );
          if (town) ribbon(side * 5.02, side * 7.26, 0.025, 0.025, "#53864b");
        }
        if (d % 6 === 0)
          piece(
            g,
            "block",
            town ? "#ffe9b0" : "#f2d39c",
            side * 1.175,
            0.017,
            0,
            0.09,
            0.018,
            1.68,
          );
        ribbon(side * 3.31, side * 3.4, 0.012, 0.012, town ? amber : "#936752");
        if (lake && side === 1) {
          ribbon(3.94, 4.03, 0.93, 0.93, cream);
          ribbon(3.94, 3.94, 0.84, 0.93, cream);
          piece(g, "block", steel, 3.96, 0.47, 0, 0.09, 0.94, 0.09);
          for (let j = 0; j < 4; j++)
            piece(
              g,
              "block",
              j % 2 ? "#79dbd0" : night ? "#8c90e9" : "#ffc469",
              6 + ((d * 7 + j * 17) % 39),
              -0.77,
              -0.55 + j * 0.31,
              0.9 + j * 0.47,
              0.03,
              0.09,
              night,
            );
        }
      }
      if (d < 0) continue;
      const nextDistrict = d >= 856 && d < lakeStart;
      const avenue = d < 410 || nextDistrict;
      const inLandmark =
        (d > 106 && d < 152) ||
        (d > 214 && d < 277) ||
        (d > 300 && d < 360) ||
        (d > 412 && d < 506) ||
        (d > 625 && d < 930);
      for (const side of [-1, 1]) {
        const signAhead =
          side === -1 &&
          PLACES.some((place) => d >= place.at + 7 && d <= place.at + 23);
        const westFrontage =
          (d > 43 && d < 58) || (d > 224 && d < 284) || (d > 520 && d < 590);
        const mosaic = d >= 1160 && d <= 1195 && side < 0;
        const clear =
          (side === 1 ? inLandmark : westFrontage) ||
          signAhead ||
          mosaic ||
          (d === 448 && side < 0);
        const treeSpacing = nextDistrict ? 18 : avenue ? 8 : lake ? 12 : 32;
        if (
          (!lake || side < 0) &&
          !clear &&
          (d < 625 || d >= 856) &&
          (d + (side === 1 ? 4 : 0)) % treeSpacing === 0
        ) {
          tree(
            at(d, side * (avenue ? 6.04 : 7.43)),
            Math.floor(d / 6) + side + 2,
            d < 410 && (d + (side > 0 ? 28 : 0)) % 40 === 0,
          );
        }
        if (lake && !mosaic && side < 0 && d % 8 === 0)
          tree(at(d, -13.2), Math.floor(d / 8));
        if ((d < 625 || d >= 856) && !clear && d % 24 === 0)
          lamp(at(d + 5, side * 4.42), side);
        if ((town || lake) && d % 12 === 0)
          for (let j = 0; j < 8; j++)
            piece(
              g,
              "globe",
              j % 3 ? "#ffb032" : "#d15d2f",
              side * (2.21 + 0.13 * j),
              0.05,
              Math.sin(d + j * 68) * 5,
              0.13,
              0.04,
              0.23,
            );
      }
    }
    const group = chunks.get(start)!;
    kit.surface(group, vertices, colors);
    // A single terrain plate beneath each block fills views between buildings.
    const floor = at(start + 24);
    if (start >= lakeStart - 48) {
      // Keep the promenade attached to its wooded inland bank around the bend.
      for (let offset = 0; offset < 48; offset += 8) {
        const d = start + offset;
        if (d < lakeStart) continue;
        const bank = at(d, -17.8);
        piece(bank, "globe", leaves[(offset / 8) % 5], 0, 1.2, 0, 9, 4.2, 12);
      }
    }
    if (start + 48 < lakeStart - 8)
      piece(
        floor,
        "block",
        start >= 624 && start < 816 ? "#b4a38e" : "#53794a",
        0,
        -0.42,
        0,
        148,
        0.26,
        96,
      );
    else
      piece(
        floor,
        "block",
        night ? "#175685" : "#038fa5",
        0,
        -0.94,
        0,
        176,
        0.26,
        104,
      );
  }
  for (let d = 0; d < 630; d += 14) {
    for (const s of [-1, 1]) {
      if (
        (s === 1 &&
          ((d > 106 && d < 158) ||
            (d > 220 && d < 298) ||
            (d > 303 && d < 358) ||
            (d > 425 && d < 515))) ||
        (s === -1 && ((d > 235 && d < 280) || (d > 524 && d < 586))) ||
        TURNS.some((t) => Math.abs(t.at + 10 - d) < 24)
      )
        continue;
      const district = d < 90 ? 0 : d < 200 ? 1 : d < 305 ? 2 : d < 410 ? 3 : 4;
      arcade(
        at(d, s * (d >= 410 ? 13 : 10), (-s * Math.PI) / 2),
        d / 14 + (s === 1 ? 1 : 0),
        district,
      );
    }
  }
  for (const p of PLACES) {
    const g = at(p.at + 21, -5.15);
    piece(g, "drum", steel, 0, 1.93, 0, 0.11, 3.86, 0.11);
    sign(g, p.name.toUpperCase(), 0, 3.42, 0.12, 4.08, 1.36);
  }
  for (const d of [30, 99, 250, 402]) {
    const g = at(d);
    for (let i = -3; i <= 3; i++)
      piece(g, "block", cream, i, 0.023, 0, 0.52, 0.025, 2.6);
  }
  // The upper deck of Chandigarh's sightseeing bus is open to the sky.
  const bus = at(236, 10, -0.35);
  const red = "#d82829",
    pane = night ? "#ffc578" : "#18414b";
  piece(bus, "block", tar, 0, 0.6, 0, 2.38, 0.34, 9.4);
  piece(bus, "block", red, 0, 1.12, 0, 2.55, 1.02, 9.7);
  piece(bus, "block", pane, 0, 2.24, 0, 2.47, 1.33, 9.62, night);
  piece(bus, "block", red, 0, 3.09, 0, 2.57, 0.48, 9.75);
  piece(bus, "block", amber, 0, 3.36, 0, 2.61, 0.08, 9.8);
  for (const side of [-1, 1]) {
    for (const z of [-2.87, 3.09]) {
      for (const [j, color] of [tar, wall, steel].entries()) {
        const diameter = [1.04, 0.64, 0.29][j];
        piece(
          bus,
          "drum",
          color,
          side * (1.2 + 0.086 * j),
          0.55,
          z,
          diameter,
          0.19,
          diameter,
        ).rotation.z = Math.PI / 2;
      }
    }
    for (let j = 0; j < 9; j++) {
      const z = 1.19 * j - 4.76;
      piece(bus, "block", red, 1.23 * side, 2.17, z, 0.08, 1.47, 0.09);
      piece(bus, "block", steel, 1.22 * side, 3.74, z, 0.06, 0.86, 0.055);
      if (j < 8)
        piece(
          bus,
          "block",
          cream,
          0.78 * side,
          3.73,
          z + 0.18,
          0.72,
          0.7,
          0.16,
        ).rotation.x = -0.13;
    }
    piece(bus, "block", cream, 1.23 * side, 4.17, 0, 0.09, 0.085, 9.7);
    piece(bus, "block", amber, 1.28 * side, 1.29, 0, 0.03, 0.24, 9.67);
    piece(bus, "block", light, 0.93 * side, 1.05, 4.9, 0.44, 0.24, 0.08, true);
    piece(bus, "block", steel, 1.39 * side, 2.59, 4.86, 0.4, 0.065, 0.11);
    piece(bus, "block", tar, 1.55 * side, 2.4, 4.86, 0.17, 0.4, 0.12);
  }
  piece(bus, "block", red, 0, 3.77, 4.79, 2.55, 0.87, 0.14);
  piece(bus, "block", tar, 0, 1.09, 4.87, 1.2, 0.43, 0.11);
  piece(bus, "block", cream, 0, 0.72, 4.9, 2.55, 0.12, 0.1);
  sign(bus, "HOP ON • HOP OFF", 0, 3.78, 4.88, 2.46, 0.71, red);
  sign(bus, "CITY BEAUTIFUL", 0, 3.04, 4.9, 2.45, 0.37, tar, amber);
  sign(bus, "CH 01", 0, 0.79, 4.98, 0.72, 0.21, amber, tar);
  sign(bus, "CHANDIGARH", -1.31, 3.08, 0, 4.88, 0.5, red, cream, -Math.PI / 2);
  mosaicCourt(kit, at(1178, -11.65, 1.14), night);
  // Human-scale cues alternate with the continuous block grid.
  tandoor(at(52, -5.75, 0.32));
  kalibard(at(132, 14.1));
  architectureMuseum(at(259, -18.5, 1.07));
  college(at(336, 18.5, -1.34));
  for (const d of [14, 48, 74]) {
    const g = at(d, 5.2);
    piece(g, "drum", steel, 0, 1.18, 0, 0.06, 2.35, 0.06);
    piece(g, "taper", d === 48 ? jade : rose, 0, 2.26, 0, 2.23, 0.51, 2.23);
    piece(g, "drum", "#bd7442", 0, 0.82, 0, 1.09, 0.09, 1.09);
    for (const side of [-1, 1])
      piece(g, "drum", amber, 0, 0.3, 0.89 * side, 0.44, 0.58, 0.44);
  }
  for (const d of [44, 104, 309, 312, 336, 340, 406]) cycle(at(d, -4.75, 1.22));
  for (const d of [23, 25, 61, 86, 107, 132, 205, 295, 320, 352, 400]) {
    const side = d % 2 ? 1 : -1;
    scooter(
      at(d, side * 4.89, side * 1.1),
      [jade, cream, "#4266b7", rose][d % 4],
    );
  }
  // A low roundabout with concentric flowering beds over the inside radius.
  const island = at(167, -13.25);
  for (const [i, size] of [16.3, 15.7, 10.5, 6.2].entries())
    piece(
      island,
      "drum",
      [wall, "#417b48", "#c54e29", amber][i],
      0,
      i * 0.17 + 0.07,
      0,
      size,
      0.23,
      size,
    );
  tree(island, 4);
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20;
    piece(
      island,
      "block",
      i % 2 ? cream : tar,
      8.03 * Math.sin(a),
      0.19,
      8.03 * Math.cos(a),
      1.26,
      0.36,
      0.22,
    ).rotation.y = a;
    piece(
      island,
      "globe",
      i % 3 ? rose : amber,
      6.61 * Math.sin(a),
      0.5,
      6.61 * Math.cos(a),
      1.1,
      0.48,
      1.1,
    );
  }
  const museum = at(263, 22, -1.07);
  piece(museum, "cast", wall, 0, 0.11, 0, 31.2, 0.6, 11.6);
  piece(
    museum,
    "block",
    night ? "#f6b661" : glass,
    0,
    1.75,
    0,
    26,
    2.85,
    6.3,
    night,
  );
  for (let i = -12; i <= 12; i += 2)
    piece(museum, "block", steel, i, 1.84, 3.22, 0.12, 2.91, 0.16);
  piece(museum, "block", "#ab593e", 0, 6.35, 0, 30, 6.51, 9);
  for (let i = -12; i <= 12; i += 4) {
    piece(museum, "drum", wall, i, 2, 4.5, 0.48, 4, 0.48);
    piece(museum, "cast", raw, i, 10.23, 0, 2.65, 1.48, 6.64).rotation.z =
      -0.17;
  }
  piece(museum, "cast", wall, 0, 3.53, 5, 30, 0.52, 2.8);
  sign(museum, "GOVT. MUSEUM & ART GALLERY", 0, 6.2, 4.55, 21, 1.65, tar);
  for (let i = 0; i < 4; i++)
    piece(
      museum,
      "cast",
      wall,
      -4,
      0.13 + i * 0.21,
      9 - i * 0.85,
      11,
      0.24,
      0.87,
    );
  const cinema = at(488, 22, -1.07);
  piece(cinema, "cast", raw, 0, 6, 0, 31, 12, 9);
  for (let i = -14; i < 15; i++)
    piece(
      cinema,
      "block",
      i % 2 ? steel : "#bb593a",
      i,
      7,
      4.75,
      0.47,
      9,
      0.86,
    );
  // Neelam's projecting curved canopy and its illuminated frontage. The
  // geometric panels are invented film posters, never a real film or logo.
  for (let i = -15; i <= 15; i++) {
    const depth = 2.03 + 3.52 * Math.sqrt(1 - (i / 16) ** 2);
    piece(cinema, "cast", raw, i, 3.6, 4.22 + depth / 2, 0.998, 0.65, depth);
    piece(
      cinema,
      "globe",
      light,
      i,
      3.59,
      4.23 + depth,
      0.24,
      0.24,
      0.24,
      true,
    );
  }
  for (const side of [-1, 1]) {
    piece(cinema, "block", cream, side * 12, 7.62, 5.27, 4.41, 6.31, 0.12);
    piece(
      cinema,
      "block",
      side === 1 ? jade : tar,
      side * 12,
      7.62,
      5.39,
      4.13,
      6.09,
      0.14,
    );
    piece(
      cinema,
      "drum",
      side === 1 ? amber : rose,
      side * 12,
      8.66,
      5.51,
      2.54,
      0.08,
      2.54,
    ).rotation.x = Math.PI / 2;
    piece(cinema, "pyramid", wall, side * 12, 6.48, 5.72, 3.57, 2.72, 0.22);
    sign(
      cinema,
      side === 1 ? "MATINEE" : "TONIGHT",
      side * 12,
      5.09,
      5.52,
      3.7,
      0.87,
      tar,
    );
  }
  piece(cinema, "block", tar, 0, 1.55, 4.61, 27, 3.1, 0.24);
  for (let i = -12; i <= 12; i += 3) {
    piece(cinema, "block", wall, i, 1.62, 5, 0.3, 3.24, 1);
    if (i < 12) {
      piece(
        cinema,
        "block",
        night ? "#dc8855" : glass,
        i + 1.5,
        1.49,
        4.79,
        2.61,
        2.74,
        0.1,
        night,
      );
      piece(cinema, "block", steel, i + 1.5, 1.49, 4.88, 0.09, 2.74, 0.1);
    }
  }
  sign(cinema, "BOX OFFICE", -7.5, 2.45, 5.53, 2.61, 0.65, tar);
  sign(cinema, "N E E L A M", 0, 9.5, 5.25, 19, 3, "#a62f23");
  sign(cinema, "C I N E M A", 0, 6.66, 5.25, 11, 1.49, tar);
  for (const [d, x] of FOUNTAINS) fountain(at(d, x));
  // Open a cross-axis between the arcades. Four pedestrian approaches meet
  // around the fountains, with the gallery and library on the 17B side.
  const civic = at(561, -21, 1.24);
  piece(civic, "cast", raw, 0, 5, -3, 39, 10, 10);
  piece(civic, "block", glass, 0, 5, 2.13, 38, 9.34, 0.36);
  for (let i = -7; i <= 7; i++) {
    piece(civic, "cast", wall, i * 2.65, 6.5, 3.32, 0.32, 6.98, 2.44);
    piece(civic, "block", wall, i * 2.65, 1.73, 4.41, 0.36, 3.46, 0.76);
  }
  for (const y of [3.42, 6.76, 10])
    piece(civic, "cast", raw, 0, y, 3.27, 39.47, 0.45, 4.23);
  sign(
    civic,
    "NATIONAL GALLERY OF PORTRAITS",
    7.24,
    4.87,
    4.67,
    21.5,
    1.71,
    tar,
  );
  sign(civic, "STATE LIBRARY", -11.23, 4.87, 4.67, 13.15, 1.71, tar);
  for (const side of [-1, 1]) {
    const walk = at(519, side * 13.5);
    for (let j = -3; j <= 3; j++)
      piece(
        walk,
        "block",
        j % 2 ? raw : wall,
        0,
        0.05,
        j * 1.68,
        18.96,
        0.06,
        1.64,
      );
  }
  for (const d of [429, 513, 543, 584]) {
    const g = at(d, 6.73 * (d % 3 ? 1 : -1));
    piece(g, "cast", wall, 0, 0.21, 0, 1.6, 0.41, 5.5);
    piece(g, "block", "#80483b", 0, 0.47, 0, 1.36, 0.12, 5.29);
    for (let j = 0; j < 6; j++) {
      piece(
        g,
        "globe",
        j % 2 ? "#388247" : "#6e9f45",
        0,
        0.72,
        j * 0.82 - 2.16,
        1.18,
        0.86,
        1.25,
      );
      piece(
        g,
        "globe",
        j % 2 ? amber : rose,
        0.18,
        1,
        j * 0.82 - 2.1,
        0.41,
        0.45,
        0.42,
      );
    }
  }
  // A long shadow gap breaks the Secretariat into double-height porticoes.
  secretariat(at(670, -20, 1.23));
  // The long lawn and its low concrete edge foreground the Assembly roof.
  for (const d of [649, 673, 697]) {
    const landscape = at(d, 22);
    piece(landscape, "block", "#718e43", 0, 0.05, 0, 23, 0.058, 24);
    piece(landscape, "cast", wall, -11.56, 0.18, 0, 0.34, 0.35, 24);
    for (let i = 0; i < 6; i++) {
      piece(
        landscape,
        "globe",
        i % 2 ? "#26623b" : "#639a43",
        -10.42,
        0.48,
        -10 + i * 4,
        2.3,
        1.21,
        4.8,
      );
    }
  }
  for (const d of [635, 650, 664]) tree(at(d, 16), d);
  for (const d of [719, 733, 774]) tree(at(d, -12), d);
  assembly(at(720, 23, -1.09));
  highCourt(at(809, -23, 1.08));
  hand(at(844, 8.5, -0.35));
  for (const side of [-1, 1]) {
    for (let d = 637; d < 734; d += 4) {
      const pond = at(d, 7 * side);
      piece(pond, "block", joint, 0, 0.093, 0, 5.53, 0.16, 3.98);
      piece(
        pond,
        "block",
        night ? "#2977a5" : "#56a5a5",
        0,
        0.185,
        0,
        5.05,
        0.06,
        3.96,
      );
      piece(
        pond,
        "block",
        night ? "#5969af" : "#abd1bc",
        Math.sin(d),
        0.22,
        0,
        1.44,
        0.01,
        0.072,
        true,
      );
    }
  }
  // Sukhna's shikaras have long rising ends and cloth awnings with a scalloped fringe.
  for (const [d, x, yaw, cloth] of [
    [1172, 8.7, 0.51, rose],
    [1195, 17, 0.78, amber],
    [1213, 9, 0.26, "#bc2861"],
    [1261, 9.4, 0.42, amber],
    [1288, 12, 0.62, rose],
    [1322, 8.6, 0.33, "#bc2861"],
    [1356, 11, 0.57, amber],
    [1392, 9, 0.47, rose],
  ] as const) {
    const g = at(d, x, yaw);
    g.position.y = -0.81;
    piece(g, "globe", jade, 0, 0.18, 0, 7, 1.05, 1.92);
    piece(g, "block", cream, 0, 0.57, 0, 4.4, 0.12, 1.67);
    piece(g, "block", cloth, 0, 0.71, 0, 2.94, 0.19, 1.47);
    for (const s of [-1, 1]) {
      piece(g, "globe", jade, s * 2.68, 0.43, 0, 2.5, 0.56, 1.24).rotation.z =
        s * 0.34;
      piece(g, "block", amber, s * 2.92, 0.75, 0, 1.81, 0.1, 0.31).rotation.z =
        s * 0.32;
      for (const end of [-1, 1])
        piece(
          g,
          "drum",
          "#863e29",
          s * 1.52,
          1.39,
          end * 0.74,
          0.09,
          1.72,
          0.09,
        );
      piece(g, "block", cloth, 0, 2.34, s * 0.55, 3.96, 0.16, 1.18).rotation.x =
        s * 0.31;
      piece(g, "block", cream, 0, 2.36, s * 0.81, 3.96, 0.08, 0.14).rotation.x =
        s * 0.31;
      piece(g, "block", light, 0, 2.15, s * 1.09, 3.98, 0.09, 0.09, true);
      piece(
        g,
        "block",
        night ? "#88beec" : "#ffde82",
        s * 0.94,
        0.025,
        s * 1.21,
        2.9,
        0.02,
        0.13,
        true,
      );
    }
    for (let i = -3; i <= 3; i++)
      piece(
        g,
        "globe",
        i % 2 ? cloth : cream,
        i * 0.55,
        2.12,
        0,
        0.72,
        0.38,
        2.31,
      );
  }
  // Swan pedal boats moored in pairs, with an open cockpit between the wings.
  for (const [d, x, yaw, hull] of [
    [1183, 7.8, 0.23, cream],
    [1187, 8.4, 0.28, amber],
    [1273, 8, 0.63, rose],
    [1277, 8.5, 0.63, cream],
    [1310, 9, 0.48, amber],
    [1338, 7.7, 0.21, cream],
    [1342, 8, 0.26, "#37cace"],
    [1374, 8.6, 0.55, rose],
    [1378, 9.3, 0.55, amber],
  ] as const) {
    const g = at(d, x, yaw);
    g.position.y = -0.81;
    piece(g, "globe", hull, 0, 0.22, 0, 4.15, 1.07, 2.46);
    piece(g, "block", tar, -0.25, 0.72, 0, 1.52, 0.11, 1.52);
    for (const s of [-1, 1]) {
      piece(
        g,
        "globe",
        hull,
        -0.39,
        0.69,
        s * 0.86,
        2.74,
        0.8,
        0.51,
      ).rotation.z = -0.22;
      piece(
        g,
        "block",
        steel,
        -0.87,
        1,
        s * 0.36,
        0.18,
        0.63,
        0.62,
      ).rotation.z = 0.19;
    }
    piece(g, "globe", hull, 1.19, 0.95, 0, 0.7, 1.62, 0.79).rotation.z = -0.33;
    piece(g, "globe", hull, 1.29, 1.79, 0, 0.45, 1.22, 0.52).rotation.z = 0.29;
    piece(g, "globe", hull, 1.35, 2.32, 0, 0.84, 0.62, 0.68);
    piece(g, "globe", tar, 1.45, 2.38, 0, 0.14, 0.14, 0.72);
    piece(g, "globe", "#ff7124", 1.82, 2.25, 0, 0.6, 0.23, 0.4);
  }
  // A cylindrical intake tower and narrow causeway punctuate the promenade.
  const tower = at(1298, 23);
  piece(tower, "drum", wall, 0, 1.9, 0, 4.31, 5.53, 4.31);
  piece(tower, "drum", glass, 0, 4.9, 0, 4.32, 0.61, 4.32);
  piece(tower, "drum", raw, 0, 5.36, 0, 5.05, 0.42, 5.05);
  piece(tower, "cast", wall, -10, 0.32, 0, 17.97, 0.56, 2.2);
  for (let j = -17; j < -2; j += 3)
    piece(tower, "drum", wall, j, -0.28, 0, 0.4, 1.5, 0.4);
  return [...chunks].map(([d, g]) => ({ d, mesh: kit.batch(g) }));
}

export function obstacle(kit: Kit, b: Beat) {
  const { prop: piece, sign } = kit,
    g = new T.Group();
  const stripe = (x: number, y: number, w: number) => {
    piece(g, "block", rose, x, y, 0, w, 0.46, 0.31);
    for (let i = -w / 2 + 0.32; i < w / 2; i += 0.72)
      piece(
        g,
        "block",
        cream,
        x + i,
        y,
        0.163,
        0.32,
        0.46,
        0.05,
        true,
      ).rotation.z = -0.26;
  };
  if (b.kind === "dodge") {
    for (const lane of [-1, 0, 1]) {
      if (lane === b.lane) continue;
      const x = lane * LANE_WIDTH;
      if (b.name === "Rickshaws") {
        piece(g, "block", jade, x, 0.8, 0, 1.9, 0.86, 2.65);
        piece(g, "block", tar, x, 1.56, 0, 1.8, 0.7, 2.5);
        piece(g, "block", amber, x, 1.99, 0, 1.94, 0.24, 2.68);
        piece(g, "block", amber, x, 1.29, 1.27, 1.92, 0.23, 0.22);
        for (const side of [-1, 1]) {
          piece(
            g,
            "drum",
            tar,
            x + side * 0.74,
            0.36,
            0.89,
            0.72,
            0.45,
            0.72,
          ).rotation.z = Math.PI / 2;
          piece(
            g,
            "block",
            rose,
            x + side * 0.71,
            0.74,
            1.34,
            0.27,
            0.16,
            0.1,
            true,
          );
        }
      } else if (b.name === "Concrete fins") {
        piece(g, "cast", "#b9aba2", x, 1.6, 0, 1.9, 3.2, 0.9);
        for (let j = -1; j <= 1; j++)
          piece(g, "cast", cream, x + j * 0.64, 1.6, 0.61, 0.26, 3.2, 0.58);
        stripe(x, 1.2, 1.99);
      } else if (b.name === "Practice nets") {
        for (const side of [-1, 1])
          piece(g, "block", tar, x + side, 1.22, 0, 0.12, 2.44, 0.12);
        for (let j = -4; j <= 4; j++) {
          piece(g, "block", cream, x + j * 0.22, 1.45, 0, 0.03, 2, 0.03);
          piece(g, "block", cream, x, 1.46 + j * 0.23, 0, 2, 0.032, 0.032);
        }
        for (let j = -1; j <= 1; j++)
          piece(g, "drum", amber, x + j * 0.14, 0.5, 0.52, 0.11, 0.99, 0.11);
        stripe(x, 0.35, 2);
      } else if (b.name === "Garden beds") {
        piece(g, "block", "#b25739", x, 0.38, 0, 2, 0.76, 1.21);
        piece(g, "block", cream, x, 0.79, 0, 2.13, 0.18, 1.36);
        for (let j = -1; j <= 1; j++) {
          piece(g, "taper", "#237748", x + j * 0.55, 1.28, 0, 0.65, 1.52, 0.76);
          piece(
            g,
            "globe",
            j ? rose : amber,
            x + j * 0.49,
            1.17,
            0.42,
            0.54,
            0.49,
            0.43,
          );
        }
      } else if (b.name === "Benches") {
        piece(g, "block", "#8f4736", x, 0.55, 0, 2, 0.23, 1);
        for (const s of [-1, 1])
          piece(g, "block", tar, x + 0.76 * s, 0.36, 0, 0.12, 0.72, 0.86);
        stripe(x, 0.99, 2.01);
      } else {
        piece(
          g,
          "block",
          b.at < 410 ? "#e99842" : "#9c5440",
          x,
          0.54,
          0,
          1.9,
          1.05,
          1.28,
        );
        for (let j = 0; j < 8; j++)
          piece(
            g,
            "globe",
            j % 2 ? "#ff9254" : "#8aa238",
            x + Math.sin(j * 4) * 0.66,
            1.13 + (j % 3) * 0.09,
            Math.cos(j * 4) * 0.4,
            0.65,
            0.61,
            0.59,
          );
        for (const side of [-1, 1])
          piece(g, "block", tar, x + 0.87 * side, 1.1, 0, 0.075, 2.2, 0.075);
        if (b.at < 410) {
          for (let j = 0; j < 8; j++)
            piece(
              g,
              "block",
              j % 2 ? rose : cream,
              x - 0.875 + j * 0.25,
              2.2,
              0,
              0.25,
              0.16,
              1.76,
            ).rotation.x = 0.17;
          if (b.name === "Book stalls")
            sign(g, "BOOKS", x, 1.59, 0.65, 1.9, 0.47);
        }
      }
      sign(g, "×", x, 0.73, 1.39, 0.57, 0.57, "#a82822");
    }
  } else if (b.kind === "jump") {
    if (
      b.name === "Fountain jets" ||
      b.name === "Reflecting pool" ||
      b.name === "Terrace jets"
    ) {
      piece(g, "block", "#309cca", 0, 0.07, 0, 7.3, 0.12, 1.3);
      for (let j = -11; j <= 11; j++)
        piece(
          g,
          "taper",
          j % 2 ? "#96f5ff" : "#21c9ed",
          j * 0.31,
          0.42,
          0,
          0.22,
          0.7 + (j % 2) * 0.13,
          0.22,
          true,
        );
    } else if (b.name === "Stadium rope" || b.name === "Mooring ropes") {
      for (let j = -7; j <= 7; j++) {
        piece(
          g,
          "drum",
          j % 2 ? cream : rose,
          j * 0.47,
          0.53,
          0,
          0.23,
          0.47,
          0.23,
        ).rotation.z = Math.PI / 2;
      }
      for (const side of [-1, 1])
        piece(g, "drum", amber, side * 3.44, 0.51, 0, 0.35, 1.02, 0.35);
    } else stripe(0, 0.55, 7.3);
    for (const side of [-1, 1])
      piece(g, "block", tar, side * 3.45, 0.44, 0, 0.14, 0.89, 0.2);
    sign(g, "↑", 0, 0.54, 0.32, 0.92, 0.92, tar);
  } else if (b.kind === "slide") {
    for (const side of [-1, 1])
      piece(g, "block", tar, side * 3.53, 1.67, 0, 0.19, 3.35, 0.28);
    const screen = b.name === "Sun screen",
      arch = b.name === "Garden arch";
    const ground =
      b.name === "Neelam marquee"
        ? "#a62f23"
        : arch
          ? "#af4a29"
          : screen
            ? "#32414a"
            : "#145461";
    piece(g, "block", ground, 0, 2.25, 0, 7.29, 1.95, 0.34);
    if (screen || b.name === "Sight screen") {
      piece(g, "cast", cream, 0, 3.44, 0, 7.54, 0.37, 1.66);
      for (let j = -7; j <= 7; j++)
        piece(g, "cast", cream, j * 0.49, 2.32, 0.38, 0.14, 1.76, 0.64);
    } else if (arch) {
      for (let j = -3; j <= 3; j++)
        piece(g, "globe", cream, j, 3.1, 0, 1.05, j === 0 ? 1.7 : 1.01, 1.23);
    } else if (b.name === "Neelam marquee") {
      for (let j = -8; j <= 8; j++)
        piece(g, "globe", amber, j * 0.42, 3.1, 0.22, 0.21, 0.21, 0.21, true);
    } else
      for (let j = -7; j <= 7; j++)
        piece(
          g,
          "block",
          j % 2 ? cream : rose,
          j * 0.49,
          3.31,
          0,
          0.49,
          0.21,
          1.55,
        ).rotation.x = 0.18;
    stripe(0, 1.34, 7.3);
    sign(g, "↓    SLIDE    ↓", 0, 2.32, 0.73, 5.68, 1.24, ground);
  } else if (b.kind === "turn") {
    const side = -b.lane;
    for (let j = 0; j < 3; j++) {
      const x = side * (3.82 - 0.32 * j);
      piece(g, "block", tar, x, 1, -j * 2, 0.12, 2, 0.15);
      sign(
        g,
        b.lane === 1 ? "❯" : "❮",
        x,
        1.88,
        -j * 2 + 0.09,
        1.6,
        1.65,
        "#ffb426",
        "#191934",
      );
    }
  }
  return kit.batch(g);
}
