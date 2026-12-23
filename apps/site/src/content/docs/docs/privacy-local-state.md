---
title: Privacy and local state
description: What solo play stores on your device, what a multiplayer room shares and how long each record lasts.
---

## Runtime boundary

Solo House games and the Night Room make same-origin static requests only. Multiplayer connects to the server that serves the room. Players need no account. Nindova has no analytics, app telemetry, advertising or app-controlled remote logging. Hosting providers may retain operational access logs outside the app’s control. Generated Dawn stills and loops remain in memory until you explicitly save or share them.

## Multiplayer

Use a nickname you are happy to share. Anyone with the invite or code can join an open lobby with space. Use a trusted network for LAN play, which sends data over plain HTTP. For Internet play, open an HTTPS invite.

- **Other players** see your nickname, readiness, connection status, current puzzle and who won. Each player receives their own board and private reconnect token. The last winner’s nickname remains visible to that round’s players in the lobby until the next start.
- **The room server** receives your nickname, room code, credentials, readiness changes, game actions and update requests. It can read individual moves. It holds player IDs, tokens, last contact, boards, progress and the winner in memory. The app saves no match history, scores or Gallery entries.
- **Your tab** can keep the code and token in `sessionStorage` under `nindova:room:v1` to reconnect on reload. Leaving or receiving an expiry response clears the ticket. With storage blocked, reloading can lose your place. The invite link and QR code contain the room address and code only.

After 12 seconds without contact you appear as reconnecting. After 60 seconds your place expires. The host role can pass to another player. The room closes within 15 minutes of creation, including replays, or earlier if everyone leaves or the server restarts. The server periodically removes expired rooms from memory. These limits apply to the game state. Hosting providers control their own access logs.

## House records

`nindova:house:adult-audience:v1` stores only the local acknowledgement that the visitor is 18 or older. It is audience framing, not identity or date-of-birth verification.

`nindova:house:v2` keeps at most one replaceable completion result per Salon game. Each result is fixed to `mode: "entertainment"` and includes schema, game, and ruleset versions, a local run identifier, completion time, and narrow authored-chapter facts. It contains no answers, errors, move history, reaction timing, percentile, cognitive inference, account, or device identifier. The app prefers a valid v2 record; otherwise it sanitizes valid results from `nindova:house:v1` into memory without deleting that legacy key. A v2 write occurs only after a new completion. The visible Gallery clear action removes both exact House result keys.

The source-only assessment-readiness contract creates no research record and no storage key. Research collection and public cognitive output remain disabled.

`nindova:house:active:v1` in session storage contains the current game, chapter, local run identifier, Lantern cover state, Stack plinth state, Diamond Run text marker, or one session-only `touched` boolean used solely to decide whether leaving needs confirmation. Pattern Court also stores its current nine-cell board, remaining tray, selected piece, and at most 18 board-and-tray snapshots for Undo. This move-level Pattern state supports same-tab recovery; it is cleared with the active record when the game ends and disappears when the tab session ends. None of it enters the completion record. Lantern and Stack also use the active snapshot for same-tab reload recovery. Diamond Run keeps position, timing, inputs, shots and misses in memory. District practice leaves the Gallery unchanged. A reload clears the unfinished run and returns to the Salon without recording a completion. Corrupt or illegal Pattern Court or Stack state resets to its authored opening.

## Night Room long-lived record

`nindova:night-state:v3` stores the latest completion facts needed for Dawn, an optional legacy Dawn variant, and the quiet tomorrow intention. It stores no tile-selection history, interaction timing, score, attendance, sleep data, exported file, label typed by the person, or device identifier.

Version 1 and version 2 state is copied into the v3 union and sanitized. The source key is retained as a migration safety measure. Missing, corrupt, unsupported, or unavailable storage fails open without blocking play.

## Night Room same-tab resume

`nindova:active-session:v4` in session storage may contain the validated Night capture, recipe-five board ID, tonight-only board profile, reachable removed-tile state, settlement phase, and internal boundary times. It survives a reload in the same tab and disappears when that tab session ends. Invalid, unreachable, old-recipe, unknown-profile, or impossible phase/reason combinations are discarded; a valid reload during settlement resumes the same quiet closure. The profile is never promoted into completion history. The record is never sent anywhere and never becomes long-lived performance history.

## Offline cache

The `/house/` worker precaches the core versioned static House graph in `nindova-house-v18` so a fresh controlled navigation works with the HTTP cache cleared and the network offline. The 3D renderer and title artwork are precached for offline play. The `/play/` worker owns the separately scoped Night shell in `nindova-session-v5`. Neither worker can read local storage or cache state keys, Dawn blobs, or share payloads. The standalone `nindova.html` registers no worker.
