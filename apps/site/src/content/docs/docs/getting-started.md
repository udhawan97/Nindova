---
title: Getting started
description: Start a solo game, join friends in a multiplayer room or run Nindova from source.
---

## Fastest path

Pick any of the eight illustrated games in [Quick play](https://udhawan97.github.io/Nindova/#quick-play). On your first visit, confirm you’re 18 or older. The game you chose opens directly. Use **How to play** for puzzle rules or choose City Run or Zombie Run in Diamond Run.

In the [House](https://udhawan97.github.io/Nindova/house/), select **Doors** to browse the five categories or **Gallery** to see your latest solo finishes. The [Night Room](https://udhawan97.github.io/Nindova/play/) stays separate. The [Diamond Run guide](../sector-sprint/) covers City Run, Zombie Run and the runner wardrobe in Table V. The [Downloads guide](../downloads/) covers the web archive and the standalone Night Room.

## Play with friends

Two to six adults can play on separate phones or computers. Open your host’s invite or scan their QR code. If you have a six-character room code, choose **Multiplayer** on the same host’s site. GitHub Pages shows setup instructions because it only serves static files.

1. **Hosting on Wi-Fi?** On one computer with Node.js 24 or newer, [unpack the web ZIP](../downloads/#host-a-room-on-wi-fi) and run `node rooms/host.mjs --lan` in the extracted folder. Open the printed **Nindova LAN** address. For players on different networks, use a separately hosted HTTPS room site.
2. Enter a nickname that everyone can see. Choose **Create a room** to pick a game and share the invite, or enter the code and choose **Join room**. Players need no account.
3. Guests choose **I’m ready**. The host selects **Start** beside the chosen game. Each player gets the same first three puzzles on their own board. Each board opens after a brief shared pause. Network delays can still affect the race.
4. The first player whose third solution reaches the server and passes its checks wins. The host can choose **Play another game**. Guests confirm readiness again. Anyone can choose **Leave room**.

Choose Pattern Court, Mirror Forge, Stack Architect, Lantern Ledger, Navakankari, Aadu Puli Aattam or Pallanguzhi. Diamond Run and the Night Room stay solo. Rooms close within 15 minutes of creation. Scores and Gallery entries are never created. See [what other players can see](../privacy-local-state/#multiplayer).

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

The root `dist/` contains the landing page, `/docs/`, `/house/`, `/rooms/`, `/play/` and `nindova.html`. Open `/house/` for the installable entertainment hub and `/play/` for the independently installable Night Room. After each worker controls its route following an online visit, its own static shell can reopen offline.

For multiplayer from source, stop the static preview and run `npm run build && npm run rooms`. Keep the terminal open while playing. The room server needs a live connection to each player.

The build also generates a direct QR for `https://udhawan97.github.io/Nindova/play/`. The pinned GitHub Pages workflow publishes the static build from `main`; the current House and Night routes are live. Physical-device QR scanning remains a separate verification lane.

## Verify

```sh
npm run check
npm test
npm run test:wall-clock
```

`test:house` covers the Grand Salon, `test:rooms` exercises multiplayer rules and a local server, and `test:arc` covers the Night Room. The browser journeys use a shared local evidence harness for preview, Chromium, failure capture and teardown. `test:seed:observe` preserves the original prototype as historical evidence only.
