import { PLACES } from "./sector-sprint.js";

// One static, downloadable ODbL layer. The map is optional and never feeds
// the collision model. All pairs are local metres east and south.
const mapUrl = new URL("./assets/tricity-map.json", import.meta.url).href;
type Layer =
  "water" | "greens" | "buildings" | "roads" | "streets" | "paths" | "anchors";
type Atlas = Record<Layer, number[][]>;
const stops = [
  [
    "Sector 8",
    "8C market",
    "The covered shopfronts open onto the café strip. Look for the tandoor beside the market.",
  ],
  [
    "Sector 9",
    "Sector centre",
    "Our leafy chowk takes its cue from the heritage peepal at Kalibard Park in 9C.",
  ],
  [
    "Sector 10",
    "Museum district",
    "The Government Museum and Art Gallery sits by Leisure Valley. Nearby, two opposing pyramids crown the Architecture Museum.",
  ],
  [
    "Sector 11",
    "College campus",
    "The college and the market mark the western end of this part of the Gedi Route.",
  ],
  [
    "Sector 17",
    "Neelam Cinema",
    "A fountain and long colonnades frame the pedestrian plaza. Look for the State Library and National Gallery of Portraits in 17B.",
  ],
  [
    "Capitol Complex",
    "Open Hand",
    "The Open Hand stands near the High Court and the Assembly. The Secretariat stretches along the western edge.",
  ],
  [
    "Mohali",
    "I. S. Bindra Stadium",
    "Sector 63 wraps around the cricket ground. Spot the low banks of floodlights above the stands.",
  ],
  [
    "Panchkula",
    "Sector 5",
    "Panchkula’s Cactus Garden is in Sector 5. Farther north is Pinjore. Nearby Chandi Mandir gave Chandigarh its name, along with a fort, or garh. Chandimandir Military Station also takes its name from the temple.",
  ],
  [
    "Sukhna Lake",
    "Lake promenade",
    "Glass birds and dancers recall the nearby Rock Garden. Look past the shikaras for the Shivalik foothills.",
  ],
  [
    "Pinjore",
    "Yadavindra Garden",
    "Terraces and fountains step down the garden in Panchkula district. In the game, start at Panchkula for both gardens.",
  ],
];
function drawMap(canvas: HTMLCanvasElement, db: Atlas, index: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const g = ctx;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  g.scale(dpr, dpr);
  const overview = index < 0;
  const [cx, cy] = overview ? [9950, 7550] : db.anchors[index];
  const k = overview
    ? Math.min((w - 34) / 17100, (h - 55) / 11800)
    : Math.min(w, h) / (index === 8 ? 2070 : 1300);
  const X = (n: number) => w / 2 + (n - cx) * k,
    Y = (n: number) => h / 2 + (n - cy) * k;
  function trace(layer: Layer, fill: string, width = 0) {
    g.beginPath();
    for (const line of db[layer]) {
      g.moveTo(X(line[0]), Y(line[1]));
      for (let j = 2; j < line.length; j += 2)
        g.lineTo(X(line[j]), Y(line[j + 1]));
    }
    if (width) {
      g.strokeStyle = fill;
      g.lineWidth = width;
      g.stroke();
    } else {
      g.fillStyle = fill;
      g.fill();
    }
  }
  g.fillStyle = "#eee8cf";
  g.fillRect(0, 0, w, h);
  trace("greens", "#b1ce98");
  trace("water", "#64c4c3");
  g.lineCap = g.lineJoin = "round";
  if (!overview) {
    trace("buildings", "#d1b698");
    trace("paths", "#fffdf0", 1);
    trace("streets", "#fffef4", 2.6);
  }
  trace("roads", overview ? "#947f61" : "#ba9d7a", overview ? 0.88 : 5.5);
  trace("roads", overview ? "#fffde8" : "#fffdf4", overview ? 0.39 : 3.55);
  function label(
    text: string,
    x: number,
    y: number,
    align: CanvasTextAlign = "center",
  ) {
    g.textAlign = align;
    g.font = "bold 12px system-ui";
    g.lineWidth = 4;
    g.strokeStyle = "#fff9dc";
    g.strokeText(text, x, y);
    g.fillStyle = "#0b363a";
    g.fillText(text, x, y);
  }
  db.anchors.forEach(([x, y], i) => {
    if (!overview && i !== index) return;
    const a = X(x),
      b = Y(y);
    g.beginPath();
    g.arc(a, b, overview ? 4.1 : 8.5, 0, Math.PI * 2);
    g.fillStyle = "#db4d21";
    g.fill();
    g.lineWidth = overview ? 1.2 : 3;
    g.strokeStyle = "#fffdf1";
    g.stroke();
    if (!overview) label(stops[i][1], a, b - 18);
    else if (i === 3) label("Chandigarh", a - 4, b - 12);
    else if (i === 8) label("Sukhna", a + 9, b + 3, "left");
    else if (i >= 6)
      label(
        stops[i][0],
        a + (i === 9 ? -9 : 7),
        b + (i === 9 ? 5 : -7),
        i === 9 ? "right" : "left",
      );
  });
  const metres = overview ? 2000 : 250;
  label(overview ? "2 km" : "250 m", 16, h - 21, "left");
  g.fillStyle = "#0c3c38";
  g.fillRect(16, h - 15, k * metres, 3);
  label("N ↑", 16, 25, "left");
}

export function openAtlas(cover: Element) {
  if (cover.querySelector("dialog[open]")) return;
  const d = document.createElement("dialog");
  d.className = "city-atlas";
  d.setAttribute("aria-labelledby", "atlas-title");
  d.innerHTML = `<header><h2 id="atlas-title">Tricity map</h2><button aria-label="Close map" data-close>×</button></header>
  <select aria-label="Explore a place" data-atlas-place><option value="">Tricity overview</option>${stops.map(([place, title], i) => `<option value="${i}">${place} · ${title}</option>`).join("")}</select>
  <canvas role="img" aria-label="Street map of the Tricity" hidden></canvas>
  <p data-map-status>Loading streets…</p>
  <p data-place-fact aria-live="polite"></p>
  <button data-atlas-practice hidden>Choose for practice</button>
  <small>© OpenStreetMap contributors · openstreetmap.org/copyright<br><a download="tricity-map.json" href="${mapUrl}">Download street data</a> · ODbL 1.0</small>`;
  cover.append(d);
  const select = d.querySelector("select")!,
    canvas = d.querySelector("canvas")!,
    pick = d.querySelector<HTMLButtonElement>("[data-atlas-practice]")!,
    status = d.querySelector<HTMLElement>("[data-map-status]")!;
  let db: Atlas | undefined;
  function redraw() {
    const i = select.value === "" ? -1 : Number(select.value);
    pick.hidden = i < 0;
    d.querySelector("[data-place-fact]")!.textContent =
      i < 0
        ? "Choose a place to zoom in and practise there. This map shows real distances. The game brings these places closer together."
        : stops[i][2];
    canvas.setAttribute(
      "aria-label",
      i < 0
        ? "Street map of the Tricity"
        : "Street map around " + stops[i].join(", "),
    );
    if (db) drawMap(canvas, db, i);
  }
  const observer = new ResizeObserver(redraw);
  select.onchange = redraw;
  pick.onclick = () => {
    const route = cover.querySelector<HTMLSelectElement>("#runStart")!;
    route.value = Number(select.value) === PLACES.length ? "7" : select.value;
    d.close();
    route.focus();
  };
  d.querySelector<HTMLButtonElement>("[data-close]")!.onclick = () => d.close();
  const leave = () => d.close();
  window.addEventListener("hashchange", leave, { once: true });
  d.onclose = () => {
    window.removeEventListener("hashchange", leave);
    observer.disconnect();
    d.remove();
  };
  d.showModal();
  redraw();
  void fetch(mapUrl)
    .then((r) => r.json())
    .then((data) => {
      if (!d.isConnected) return;
      db = data;
      status.hidden = true;
      canvas.hidden = false;
      redraw();
      observer.observe(canvas);
    })
    .catch(() => {
      status.textContent =
        "Map unavailable. You can still browse stops and choose a practice run.";
      status.hidden = false;
      canvas.hidden = true;
    });
}
