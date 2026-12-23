---
title: Testing
description: Verification commands for solo games, multiplayer rooms and the Night Room.
---

Nindova distinguishes three evidence levels:

- **Verified** — directly observed on a rendered or release-facing surface.
- **Source-proven** — supported by code or deterministic tests but not observed on every target device.
- **Untested risk** — plausible behavior that still lacks the required human/device evidence.

## Gates

- `test:unit` proves motif and layer counts for both Night profiles, deterministic recipes, exhaustive 382-state Gentle and 510-state Deeper solvability, contrast and brand rules, state migration, Dawn boundaries, plus the 24-point/16-mill Navakankari fixture, exact 23-point Aadu graph, and Pallanguzhi traversal. Architecture checks keep navigation, Salon lifecycle, Sector Sprint protocol, and browser infrastructure out of their former shallow callers; a direct navigation test covers cancel, retry, confirmed exit, History destination, and restored scroll.
- `test:house` enters all five category doors and completes every chapter, study, or Act of all eight Salon games through production controls. It exercises Diamond Run through its text route. It also checks visible classic-source disclosures, 44px board choices, v1→v2 Gallery recovery, Diamond Run boundaries, compact active storage, phone/desktop rendering, keyboard/focus and nonvisual Stack state, cancel→retry→leave scroll continuity, Escape focus restoration for both destructive dialogs, adult-boundary behavior, result replacement, corrupt recovery, Gallery clearing, responsive layouts, same-origin requests, direct Night isolation, and cold offline navigation.
- `test:rooms` builds the site and checks all seven games, the six-player limit, readiness, private boards, stale moves, host transfer and expiry. Its browser test connects separate desktop and touch Chromium contexts to a local Node server. It checks the invite link, QR contents, joining, reload recovery, wins in Mirror Forge and Lantern Ledger, replay and Gallery isolation.
- `test:runner-feel` checks Diamond Run gameplay and recovery, phone and desktop layouts, the text route, reduced motion, suspension, the foreground limit and reload behavior.
- With Playwright WebKit installed and a root build available, `node tests/browser/diamond-webkit.mjs` checks repeated cold starts and practice in phone and desktop viewports. Run `node tests/browser/quick-play.mjs --webkit` to exercise consecutive 3D starts in the same tab.
- Assessment-readiness unit coverage proves unsupported evidence leaves gates unmet, entertainment results are ineligible, and even a complete evidence fixture cannot authorize research collection or public cognitive output.
- `test:public` covers the landing page and visual-identity docs at 320, 375, 414, 768, and 1440px, real image loading, 44px calls to action, 200% zoom, reduced motion, and horizontal overflow.
- Quick play coverage in `test:public` opens all eight games from the site and from the House at 320, 375 and 1440px under both build paths. It checks the adult prompt, touch targets, keyboard launch, rules, unfinished play, reload, exit and the separate room path.
- `test:arc` removes all 18 pairs through `window.__ct`, asserts `intake → play → settling → end`, immutable copy, local completion, screenshots, and zero browser errors.
- `test:portrait` covers 320, 375, 414, 768, and 1440px surfaces, 44px targets, semantic labels, keyboard pairing, 200% zoom, reduced motion, and horizontal overflow.
- `test:layered` proves real visual overlap and z-order, the structural Gentle/Deeper distinction, Deeper's one opening pair, covered/side-blocked semantics, synchronous pair removal, the paired bloom, qualitative path reflection, optional Image Drift, reduced-motion opacity, Rest, and deliberate same-night return.
- `test:self-closing` proves help does not play, reviewer and production caps remain distinct, and no-input/partial/selected-tile paths converge on Rest by the global deadline.
- `test:night` covers corrupt recovery, old active-record cleanup, unknown-profile rejection, “Not now” return, Gentle and Deeper reload resume, same-night board identity, v3 completion, and replay idempotence.
- `test:dawn` serves the composed build and verifies morning boundaries, the rendered kitchen composition, local PNG download, share cancellation, loop fallback, and a real browser loop.
- `test:pwa` verifies base-path landing routes; House worker scope, cache migration, source-only assessment exclusion, HTTP-cache-cleared cold offline entry, and same-origin requests; plus Night manifest/scope, offline cache ownership, denied-audio operation, same-tab resume, offline closure, quiet tomorrow intent, and standalone independence. The harness observes the real static product and does not fulfill or mock network routes.
- `test:wall-clock` leaves a production Session untouched through its twelve-minute automatic settle and the absolute fifteen-minute ceiling.

## Multiplayer checks on real devices

Run `npm run test:rooms` for local coverage. To check a LAN, start [the ZIP host](../downloads/#host-a-room-on-wi-fi), scan the invite on a second device, play a round and swap winners on replay. To check an Internet deployment, repeat on the deployed HTTPS address using different networks. The local browser journey alone cannot establish camera scanning, network reachability or hosted availability.

## Release commands

```sh
npm run check
npm test
npm run test:wall-clock
```

Interface changes also require visual inspection at phone and desktop widths. Automation cannot close the current real-device screen-reader or Punjabi cultural-review limitations.

The browser journey modules share `tests/browser/evidence-harness.mjs` for preview, Chromium context, capability adapters, failure/request capture, and fail-clean teardown that attempts every owned resource. Journey code remains responsible for user-visible behavior and assertions; the harness is not product authority.
