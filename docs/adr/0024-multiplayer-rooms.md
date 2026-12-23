# Multiplayer rooms for seven Salon games

**Status** Proposed for v0.8.0. Public hosting is a separate deployment decision.

## Scope

The requested competition needs a shared authority for moves and the finish. Restrict networked play and comparison to the optional `/rooms/` route. Keep the five-part solo Salon, Gallery, Diamond Run, Night Room, standalone HTML and both offline caches independent. The local play constraints in [ADR 0013](./0013-add-the-adult-nindova-house.md) and [ADR 0019](./0019-group-the-grand-salon-and-add-classic-rule-studies.md) continue to apply to solo play.

## Rules

Two to six adults join by code. The host chooses Pattern Court, Mirror Forge, Stack Architect, Lantern Ledger, Navakankari, Aadu Puli Aattam or Pallanguzhi. The classics remain authored studies. Once all guests are ready, one start action opens independent boards on the same first three puzzles. The host and guests wait for the same server opening time, allowing a lobby update before the reveal. Network delay can affect the outcome.

Each board uses the existing Salon lifecycle. The server validates the player token, round, move sequence and action. Pattern Court omits automatic placement. The first player to complete puzzle three on the server wins. After a win only the host can reopen the lobby. Replays require renewed readiness and share the original 15-minute room limit. There are no scores, rankings, Gallery writes or player accounts.

## Hosting and data

The Node LAN host and a separately deployable Cloudflare Worker share the same rules and same-origin JSON endpoint. GitHub Pages serves static instructions. Room data lives in server memory, including nicknames, player credentials, readiness, last contact, boards and winner. The server processes individual moves. Each player receives only their own board and token alongside shared progress. The browser can keep the code and token in tab storage for reconnects. The application writes no match history or telemetry.

After 12 seconds without contact the room shows a player reconnecting. After 60 seconds their place expires and a remaining player can become host. If everyone else leaves during play, the remaining player returns to the lobby. A server restart can end a room early. Use trusted networks for plain HTTP on LAN and HTTPS for Internet hosting.
