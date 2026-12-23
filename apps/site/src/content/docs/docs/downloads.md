---
title: Downloads
description: Choose the House, Night Room, standalone file or web archive with the multiplayer host.
---

## Start in a browser

- **[Enter Nindova House](https://udhawan97.github.io/Nindova/house/)** — the current live Grand Salon and Gallery, published from `main`. It can be installed from a supporting browser after the first online visit.
- **[Visit the Night Room](https://udhawan97.github.io/Nindova/play/)** — the current live Masala Mound Session and its separately scoped offline PWA.

Both solo applications use static files. The GitHub Pages site offers multiplayer setup instructions. To play together, open the invite from a room server or host one on your network.

## Tagged v0.8.0 files

Choose the [v0.8.0 web archive](https://github.com/udhawan97/Nindova/releases/tag/v0.8.0) for Diamond Run or multiplayer. The standalone file contains the Night Room only.

| File | Use it when | What is included |
| --- | --- | --- |
| [Standalone HTML](https://github.com/udhawan97/Nindova/releases/download/v0.8.0/nindova-v0.8.0.html) | You want one portable file | Night Room only; no service worker or install step |
| [Web archive](https://github.com/udhawan97/Nindova/releases/download/v0.8.0/nindova-web-v0.8.0.zip) | You want to host solo games or multiplayer | Site, docs, House PWA, Night PWA, standalone file and Node room host |
| [SHA-256 checksums](https://github.com/udhawan97/Nindova/releases/download/v0.8.0/SHA256SUMS.txt) | You want to verify either download | Published digests for the HTML and ZIP |

## Host a room on Wi-Fi

Use a trusted network because the LAN host uses unencrypted HTTP. One computer needs Node.js 24 or newer. Extract the web archive, open a terminal in the folder containing `index.html` and run the following command.

```sh
node rooms/host.mjs --lan
```

No npm install is needed for the ZIP. Open the **Nindova LAN** address on each phone or computer on that network. The `127.0.0.1` address works only on the host computer. [Create a room and invite friends](../getting-started/#play-with-friends). Keep the process running while you play. Press Ctrl+C to stop it and close its rooms.

For Internet play, use a link from a separately deployed HTTPS host. The source includes a [Worker configuration](../architecture/#multiplayer-hosting). GitHub Pages serves the game and instructions without running rooms.

## Host online

[Set up a copy on Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/udhawan97/Nindova) with your own Cloudflare and GitHub accounts. This creates a repository copy and a Worker. Review the repository name and confirm the free plan before continuing. Use Node 24, the repository root, `npm run build` and `npx wrangler deploy`. Leave the Durable Object binding in place. Open the resulting HTTPS address at `/rooms/` and share it with your group. Everyone plays from that address. Players need no account.

Rooms use a request for each move and regular updates while connected. The [free service has usage limits](https://developers.cloudflare.com/durable-objects/platform/pricing/). Reaching a limit or restarting the server can interrupt a game.

## Verify a tagged download

Place the downloaded file and `SHA256SUMS.txt` in the same folder, then run the command for that file:

```sh
# Standalone HTML
grep ' nindova-v0.8.0.html$' SHA256SUMS.txt | shasum -a 256 -c -

# Web archive
grep ' nindova-web-v0.8.0.zip$' SHA256SUMS.txt | shasum -a 256 -c -
```

The release contains ordinary HTML and ZIP files, not a signed or notarized native application. Your browser may ask you to confirm an HTML download. Nindova has no background native updater: tagged files update only when you replace them, while the live PWAs update their static caches after a successful online visit.

## Build the current House and Night Room

Current source requires Node.js 24 or newer:

```sh
git clone https://github.com/udhawan97/Nindova.git
cd Nindova
npm install --ignore-scripts
npm run build
npm run preview
```

Open `http://127.0.0.1:4173/house/` for the House, `/play/` for the Night Room, `/docs/` for documentation, or `dist/nindova.html` for the current standalone Night file.

For multiplayer, stop the preview and run `npm run build && npm run rooms` in the source checkout.

There is no native macOS, Windows, Linux, iOS, or Android installer in this repository. Desktop and mobile support is through a modern browser or PWA. The native iOS Wall remains deferred.
