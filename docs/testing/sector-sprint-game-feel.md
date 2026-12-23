# Chandigarh Diamond Run acceptance

[ADR 0023](../adr/0023-chandigarh-diamond-run.md) defines the current course. Use `npm run check` to typecheck, exercise the engine and build the static site. Run the checks below on the composed build.

- `node tests/browser/sector-sprint-feel.mjs` plays City Run and Zombie Run through keyboard and on-screen controls. Check all nine districts, five crossings, three dishes, guard recovery, two-shot armour, cancelled touches, retry and Assist. Inspect the screenshots of the museum bus, Neelam, the mosaic courtyard and the finish on the lake.
- `node tests/browser/diamond-access.mjs` covers the wardrobe and atlas by keyboard, cancellation, WebGL fallback, every practice start, both text routes, reduced motion, pause, reload and the ten-minute foreground limit. Only a finished full run can record the version 4 Gallery result.
- `node tests/browser/diamond-webkit.mjs` cycles the nine runner and outfit combinations across sixteen cold starts and checks the handoff from a moving 3D course to text.
- Desktop 1440×900 and phones 375×812 and 320×568 must render without horizontal overflow. Action targets measure at least 44×44 CSS pixels. Check the cover and wardrobe in landscape too.
- After a root build, run `node tests/browser/diamond-performance.mjs` on a GPU-backed Chromium host. It samples three sets of 120 active frames per viewport with 4× CPU throttling, saves raw intervals, each p95 and the worst frame in `intervals.json`, and requires a median sampled p95 below 35 ms.
- Check the public page and House entry with `node tests/browser/public-surface.mjs`. Run `node tests/browser/pwa-offline.mjs` and `node tests/browser/seed-asserted.mjs` separately. Check same-origin requests, cache migration and offline start.

Generated evidence stays in ignored `artifacts/chandigarh-redesign/`. Automated viewport checks leave physical Mobile Safari, thermal behaviour, VoiceOver and local player feedback to device and play sessions.
