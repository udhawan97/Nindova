---
title: Getting started
description: Run, build, and verify the current Nindova House and Night Room source.
---

## Fastest path

Pick any of the eight illustrated games in [Quick play](https://udhawan97.github.io/Nindova/#quick-play). On your first visit, confirm you’re 18 or older. The game you chose opens directly. Use **How to play** for puzzle rules or choose City Run or Zombie Run in Diamond Run.

In the [House](https://udhawan97.github.io/Nindova/house/), select **Rooms** to browse the five categories or **Gallery** to see your latest finishes. The [Night Room](https://udhawan97.github.io/Nindova/play/) stays separate. The [Diamond Run guide](../sector-sprint/) covers City Run, Zombie Run and the runner wardrobe in Table V. The [Downloads guide](../downloads/) separates those live surfaces from the tagged v0.8.0 files and the current source build.

## Run from source

Nindova uses an npm workspace with Vite House and Session packages plus an Astro/Starlight site package. Node.js 24 or newer is required.

```sh
npm install --ignore-scripts
npm run dev:house
npm run dev:session
```

The development servers bind to `127.0.0.1`. Run House, Night Session, and the public site separately with `dev:house`, `dev:session`, and `dev:site`.

## Build the complete release surface

```sh
npm run build
npm run preview
```

The root `dist/` contains the landing page, `/docs/`, `/house/`, `/play/`, and `nindova.html`. Open `/house/` for the installable entertainment hub and `/play/` for the independently installable Night Room. After each worker controls its route following an online visit, its own static shell can reopen offline.

The build also generates a direct QR for `https://udhawan97.github.io/Nindova/play/`. The pinned GitHub Pages workflow publishes the static build from `main`; the current House and Night routes are live. Physical-device QR scanning remains a separate verification lane.

## Verify

```sh
npm run check
npm test
npm run test:wall-clock
```

`test:house` is the Grand Salon browser gate; `test:arc` is the Night Room Rasoi regression gate. All browser journeys use one local evidence harness for preview, Chromium, failure capture, and teardown without mocking product routes. `test:seed:observe` preserves the rejected original prototype as historical evidence only; it is not a release pass.
