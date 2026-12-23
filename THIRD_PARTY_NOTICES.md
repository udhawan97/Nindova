# Third-party notices

The composed Nindova website and documentation include these redistributed font files:

- **Geist Variable** — Copyright 2024 The Geist Project Authors. Licensed under the SIL Open Font License 1.1. The complete license is shipped at `/licenses/geist-OFL-1.1.txt`.
- **Newsreader Variable** — Copyright 2020 The Newsreader Project Authors. Licensed under the SIL Open Font License 1.1. The complete license is shipped at `/licenses/newsreader-OFL-1.1.txt`.

Build and development dependencies retain their own licenses in the npm dependency tree and are not part of the standalone Session runtime.

The Nindova mark, utensil silhouettes, ornaments, and derived interface assets in `apps/site/public/brand` and `apps/session/assets/motifs` are original project artwork dedicated to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Their manifest and design guidance are preserved in `docs/brand/`.

The build and verification workflow also uses these pinned open-source packages without shipping their code in the standalone Session runtime:

- **qrcode 1.5.4** — QR generation at build time and in multiplayer rooms, with **dijkstrajs 1.0.3**. [Both MIT notices](./apps/site/public/licenses/rooms-qr.txt) ship with the web bundle. [MIT-licensed source](https://github.com/soldair/node-qrcode).
- **pngjs 5.0.0** — PNG inspection in browser tests. [MIT-licensed source](https://github.com/lukeapage/pngjs).
- **jsQR 1.4.0** — QR decoding in browser tests. [Apache-2.0-licensed source](https://github.com/cozmo/jsQR).

The GitHub Pages workflow pins these GitHub-maintained MIT-licensed actions to full commit hashes: [checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node), [configure-pages](https://github.com/actions/configure-pages), [upload-pages-artifact](https://github.com/actions/upload-pages-artifact), and [deploy-pages](https://github.com/actions/deploy-pages). GitHub Pages is the external static host; it may retain operational access logs outside Nindova's control.

## Diamond Run

The House bundles Three.js 0.188.0 locally for the Chandigarh WebGL renderer.

The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

### Tricity map

[Tricity street data](./apps/house/src/assets/tricity-map.json) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). This derived database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The map dialog offers a local copy for download. See [map provenance and processing](./apps/house/src/assets/diamond-run.md).
