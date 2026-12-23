# Diamond Run artwork and map data

The 1672 × 941 WebP cover is an original AI-generated illustration created with the built-in image generation tool for Nindova. It depicts Gurpreet in a mustard jacket, teal backpack and red scarf on a sunset approach to a fictional grouping of Chandigarh landmarks. Typography, icons and controls are live HTML and SVG. The 3D road, buildings, local food, characters, scenery, lighting, animation and audio are generated in code. The previous Chandigarh illustration and sprite sheets remain as historical source assets.

## Tricity map

The [downloadable street layer](./tricity-map.json) is derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and provided under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The in-game map includes the attribution and a local download of the same database.

Source geometry came from the [Geofabrik Northern Zone extract](https://download.geofabrik.de/asia/india/northern-zone.html) dated 2026-12-22 and the outer shore of [Sukhna Lake](https://www.openstreetmap.org/relation/8421510) on 2026-12-23. The selection used first vertices within 76.723–76.922° E and 30.662–30.82° N. Data is incomplete outside that extent. Buildings and minor ways are selected near the stops. The geometry omits names, addresses, account metadata and other tags.

Each flat array is a sequence of alternating east and south coordinates in approximate local metres. Multiply longitude minus 76.72 by 95,700 and 30.81 minus latitude by 110,870, then round to metres. Lines were simplified with a 3 m tolerance for major roads, 5 m for green spaces, 2 m for the lake and 1.5 m otherwise. Streets, paths and buildings extend roughly 1120, 770 and 725 metres respectively around the anchors. Distances on this orientation map are approximate.

The anchors are at or near OSM node 14411474312 (8C), node 5333405129 (Sector 9), way 129784715 (museum), way 129790690 (college), way 129774347 (Neelam), node 1431104888 (Open Hand), way 664455147 (stadium), node 10543493301 (Panchkula Sector 5), node 5839948187 (lake viewpoint) and way 138959019 (Pinjore). The independently authored race uses fictional coordinates. See the [design and place references](../../../../docs/adr/0023-chandigarh-diamond-run.md).
