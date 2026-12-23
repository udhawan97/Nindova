# Nindova

Nindova is an adults-only house of authored entertainment games. Its separate Night Room remains a bounded nightly game that replaces an unbounded late-night loop with a simple mental exercise and an ending it cannot bargain away.

## Language

**Nindova House**

The product-wide entry and spatial home for adults 18 and over. It contains the Grand Salon, the Gallery, and a door to the separately bounded Night Room.
_Avoid_: casino, arcade, assessment platform

**Grand Salon**

The entertainment room containing eight authored games, organized behind five category doors, with five chapters, studies, or encounters each. Solo progress is local to the current chosen game and never becomes a population comparison, intelligence claim, streak, randomized reward, or endless attention loop.
_Avoid_: test center, leaderboard, daily challenge

**Multiplayer**

An optional room at `/rooms/` where 2–6 adults race through the same first three puzzles of one of seven Salon games. The first player whose third solution the server accepts wins. The host can reopen the lobby for another game. The server holds room state in memory. Each room lasts at most 15 minutes, including replays. There are no scores, accounts or Gallery entries. Diamond Run and the Night Room stay solo. See [ADR 0024](./docs/adr/0024-multiplayer-rooms.md).
_Avoid_: leaderboard, public matchmaking, full traditional match

**Chandigarh: Diamond Run**

A single five-part House game with two modes, City Run and the opt-in Zombie Run. The internal route remains `sector-sprint`. Run through the tree-lined Gedi / Azaadi Route in Sectors 8–11, Sector 17’s plaza and the Brutalist Capitol Complex. Detour through Mohali and Panchkula before reaching Sukhna Lake. This is a compressed fictional course. Lane changes, turns, jumps and slides lead to five diamond gates. Only Zombie Run adds pulse-gun combat against fictional zombies. Each diamond advances the route without creating an inventory or a reward.

The text route supports both modes without reflex timing, motion, sight or sound. Switching to reduced motion retains progress and the remaining budget. Ten foreground minutes close an unfinished table. Pause, hidden tabs, blur and exit confirmation suspend that clock. Reload discards an unfinished run. Both modes offer Classic and Switchback patterns from the start. A full run in either mode can replace the single latest completion in the Gallery. District practice never changes it. See [ADR 0023](./docs/adr/0023-chandigarh-diamond-run.md), which supersedes ADR 0022 for this game.
_Avoid_: endless runner, score attack, lives, health, franchise clone, sleep inducer

**Gallery**

A local ledger that may show only the most recent completed reading per Salon game. An entry is descriptive provenance, not a score, rank, collection, or longitudinal profile.
_Avoid_: trophy room, achievements, performance history

**Night Room**

The existing bounded Session surface at `/play/`. Every Two-Loop, copy, duration, privacy, and ending constraint below remains scoped to it.
_Avoid_: bonus mode, unlock

**Session**

One complete nightly arc from voluntary entry through Rasoi Pairs to the quiet end card.
_Avoid_: Round, level, run

**Rasoi Pairs**

The fixed 36-tile pair-removal exercise inspired by Mahjong solitaire. It is not traditional four-player Mahjong.
_Avoid_: Mahjong clone, challenge mode

**Tile**

One kitchen form on the board. A Tile can be free, selected, covered, or settled.
_Avoid_: Prize, collectible, card

**Masala Mound**

The 36-Tile Rasoi board. A Tile is free when no Tile overlaps it from above and at least one horizontal side is open.
_Avoid_: Level, rack, challenge board

**Board profile**

The equal, tonight-only shape of Masala Mound: Gentle stack or Deeper stack. A profile changes authored occlusion, never rank, payout, deadline, or ending.
_Avoid_: Level, ability, beginner, expert, unlock

**Safe pair**

Two matching free Tiles. Help may identify a Safe pair but cannot remove it.
_Avoid_: Winning move, hint currency

**Brass bloom**

The brief, uniform visual and optional sound response when a legal pair leaves the board. It is predictable confirmation, not a prize or dopamine claim.
_Avoid_: Kaboom, reward burst, combo

**Rasoi Image Drift**

The optional response-free closing prompt that carries three deterministic kitchen forms away from the board and toward Rest. It is an unvalidated screen-away design hypothesis.
_Avoid_: Sleep technique, cognitive shuffle, memory test, second level

**Settle**

The uniform response when a pair leaves the board or when the hidden production boundary closes an unfinished Session.
_Avoid_: Score, clear bonus, failure

**Night ID**

The immutable Dawn date, captured IANA time zone, and recipe version that select one deterministic board. It is captured once when a Session begins.
_Avoid_: Daily seed, streak day, attendance date

**Dawn**

The before-noon return to the previous Session’s kitchen forms, rendered at first light as the product’s only between-Session pull.
_Avoid_: Daily reward, check-in bonus, morning streak

**Dawn keepsake**

A user-initiated local still or subtle silent loop made from Dawn without scores, counts, or attendance signals.
_Avoid_: Achievement card, completion badge

**Wall**

A deferred native boundary that may redirect selected unbounded apps to Nindova at a chosen nightly time. It is not implemented in this repository.
_Avoid_: Shipped feature, app blocker

**Dismissal**

The single “Not now” choice. In the future Wall it removes the Gate for the night without guilt; Nindova remains available for voluntary entry later that night. The browser intake demonstrates the same agency without claiming native interception.
_Avoid_: Failure, skip penalty, lockout
