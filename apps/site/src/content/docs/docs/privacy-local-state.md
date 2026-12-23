---
title: Privacy and local state
description: What Nindova House and the Night Room store, what their offline caches contain, and what never leaves the device.
---

## Runtime boundary

The House and Night Room make same-origin static requests only. They have no account, analytics, app telemetry, advertising, app-controlled remote logging, social SDK, or third-party runtime requests. The House bundles Three.js locally. A static host may retain operational access logs outside the app's control. Generated Dawn stills and loops remain in-memory blobs until the person explicitly saves or shares them.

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

The `/house/` worker precaches the core versioned static House graph in `nindova-house-v16` so a fresh controlled navigation works with the HTTP cache cleared and the network offline. The 3D renderer and title artwork are precached for offline play. The `/play/` worker owns the separately scoped Night shell in `nindova-session-v5`. Neither worker can read local storage or cache state keys, Dawn blobs, or share payloads. The standalone `nindova.html` registers no worker.
