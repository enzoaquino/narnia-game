# Big Maps, Weapons and Bosses — Design

**Date:** 2026-11-23
**Status:** Implemented (2026-11-23)
**Extends:** `2026-11-22-narnia-engine-design.md` (the engine spec). When this
work lands, the engine spec is updated to match. This file records the design
and the reasons for it.

## Goal

Add three engine features while the kids finish their outline:

1. **Big maps.** Rooms can be larger than the screen, and a camera follows Lucy so she can explore.
2. **Weapons.** There are three: dagger, sword and bow. Lucy starts with the dagger, finds the others and switches between the ones she has.
3. **Bosses.** A boss is a big enemy with a health bar and a charge-attack pattern that gets harder at half health.

The Room 1 placeholder (Lantern Waste) grows to show all three. It is still a placeholder until the kids' outline replaces it.

**Out of scope:**
- Limited arrows and arrow pickups.
- Several bosses fighting at once.
- Zelda-style screen-flip scrolling.
- Weapon upgrades.
- Rooms 2–5.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Camera | Smooth follow, centred on Lucy, clamped to the map edges, whole pixels | The user asked for scrolling as she moves. Clamping means nothing outside the map ever shows. Whole pixels keep the art crisp. |
| Map size | Any size from one screen (16×11) up to 64×44 tiles | One screen still works, so today's rooms stay valid. The cap keeps validation readable and phones fast. |
| Weapons | Dagger, sword, bow. Start with dagger; find or receive the others; switch with Q or a Swap button | Matches the book (Father Christmas's gifts). Finding weapons rewards exploring. |
| Arrows | Unlimited | The user's choice: simpler, and nobody gets stuck without arrows. |
| Boss | One generic `Boss` class configured per boss. Maugrim is the placeholder | A new boss means config plus sprites plus one registry line. Who the bosses are is up to the kids. |
| Enemy registry | Wolves and bosses plug into one `ENEMY_TYPES` table | This was already on the room-2 prep list. Without it, the boss would need edits in five places. |
| Where to try it | Room 1 grows to 2×2 screens and gains the pickups and Maugrim | The user's choice. |

## 1. Big maps and the camera

**Room size**
- `config.js`: `ROOM_COLS`/`ROOM_ROWS` are renamed `SCREEN_COLS`/`SCREEN_ROWS` (16×11). They are the screen size and the minimum map size.
- New `MAP_MAX = { cols: 64, rows: 44 }`.
- A map is an array of 11–44 strings, all the same length, each 16–64 characters.
- Validation reports:
  - too few or too many rows or columns;
  - rows of unequal length (naming the row and its length).
- Entity positions are checked against the map's real size.

**Room runtime**
- `Room` gains `cols`, `rows`, `width` and `height` (in pixels).
- `isSolidAt` already treats outside-the-map as solid. It uses the real size.

**Camera**
- New pure module `src/game/camera.js` with `cameraFor(focusX, focusY, mapW, mapH, viewW, viewH) → { x, y }`.
- It centres on the focus point, clamps to `[0, mapW - viewW]` (and likewise for height), and rounds to whole pixels.
- A map exactly one screen in size always gives `{ 0, 0 }`.
- The view is 256×176 (the play area below the HUD).
- `PlayScene.render` computes the camera from Lucy's centre each frame.

**Drawing**
- New renderer helper `withClip(x, y, w, h, draw)` clips drawing to the play area, so the scrolling world never draws over the HUD.
- `drawRoom(r, room, camera)` draws the world translated by `-camera`, and only the tiles that overlap the view.
- Entities outside the view are skipped by bounding box.

**Fixed on screen** (drawn in screen space, after the world)
- HUD.
- Boss health bar.
- Death overlay.
- Dialogue box.

**Behaviour that doesn't change**
- Enemies, NPCs and pickups update everywhere on the map.
- Wolves still chase only within `WOLF.chaseRadius`.

## 2. Weapons

**Stats** (`config.js`, `WEAPONS`, in this order):

| | dagger | sword | bow |
|---|---|---|---|
| kind | melee | melee | ranged |
| damage | 1 | 2 | 1 (per arrow) |
| attack time | 0.18 s | 0.25 s | 0.20 s (Lucy holds still) |
| cooldown | 0.10 s | 0.15 s | 0.45 s |
| reach × width | 9 × 6 | 12 × 8 | — |
| arrow | — | — | 160 px/s, 8×3 box (3×8 vertical) |

Every melee attack time stays shorter than `WOLF.hurtTime` (0.3 s), so one swing is one hit. A test asserts this.

**Player**
- `swordTimer`/`swordBox` become `attackTimer`/`attackBox()`. `attackBox()` returns a hitbox only for melee weapons.
- `weapons` is a list of owned weapons, kept in `WEAPONS` order. `weapon` is the current one.
- `addWeapon(kind)` adds a weapon and equips it. Getting a weapon you already have does nothing.
- `switchWeapon()` cycles to the next owned weapon. It is allowed only when Lucy isn't attacking.
- `takeShot()` returns an arrow spec once, at the start of a bow attack, then `null`.

**Arrows** (`src/game/projectiles.js`, class `Arrow`)
- An arrow starts just in front of Lucy in her facing direction.
- It stops on a solid tile (NPC tiles count as solid), on leaving the map, or on hitting an enemy.
- A hit calls `enemy.hurt(damage, fromX, fromY)`, measured from the arrow's centre.

**Room**
- Melee hits use `p.attackBox()` and `WEAPONS[p.weapon].damage`.
- Arrows update and hit in `Room.update`, and are drawn with the world.

**Pickups**
- `sword` and `bow` are new pickup entity types.
- Touching one calls `player.addWeapon(kind)`.
- The pickup's sprite is the weapon's 8×8 icon.

**Room API**
- `room.giveWeapon(kind)`, for gifts in hooks.

**Input**
- `KeyQ` and `TouchSwap` map to a new `switchWeapon` action.

**Touch**
- The Sword button becomes **Attack** (`#btn-attack`), because it now uses whatever weapon is equipped.
- A smaller **Swap** button (`#btn-swap`) appears above it only when Lucy owns more than one weapon.
- `attachTouch` returns `{ setSwapVisible(bool) }`. Each frame, `main.js` passes it `game.canSwitchWeapon`, which `PlayScene` sets each update and the other scenes leave false.

**HUD**
- The current weapon's 8×8 icon sits to the right of the hearts.

**Hints**
- Keyboard: `Arrows/WASD move · Space attack · Q switch · E talk`.
- Touch: `D-pad move · Attack · Swap · Talk`.
- Prompts change from "Tap Sword…" to "Tap Attack…".

**Carrying weapons between rooms**
- `game.weapons` and `game.weapon` hold the current loadout across rooms. A new game resets them to `['dagger']` / `'dagger'`.
- `PlayScene` gives the room a copy of the loadout at entry and keeps that copy, `entryLoadout`.
  - **Death:** the room is rebuilt with `entryLoadout`, so pickups grabbed during the failed attempt reappear and must be found again.
  - **Completion:** the player's loadout is copied back to `game`.

**Save**
- Becomes `{ roomIndex, weapons, weapon }`, written at room entry.
- `load()` keeps only known weapon names, always includes `dagger`, and falls back to `dagger` if `weapon` isn't owned.
- Old saves (`{ roomIndex }` only) load with just the dagger.

## 3. Bosses

**Enemy registry** (`src/game/enemies.js`, `ENEMY_TYPES`)
- Each entry looks like `{ create(col, row, rng), footprint: { cols, rows }, heartDropChance, boss }`.
- Entries: `wolf` (1×1) and `maugrim` (2×2, boss).
- `roomdef.js` builds `ENTITY_TYPES` from this table plus `npc`, `key`, `heart`, `sword` and `bow`.
- Validation checks that every tile of an enemy's footprint is inside the map and not solid.
- `Room.spawn` and `drawRoom` look enemies up in the table. `drawRoom` draws every enemy the same way, from `sprites()` (a list of name, position and alpha), so adding an enemy type means no new drawing code.

**Rulings made during implementation**
- A hit wakes a sleeping boss (the health bar appears).
- Bosses ignore knockback.
- Dialogue queued when a boss is beaten waits until he has finished running off, so the player sees him go. Once the room is complete, queued dialogue always shows before the next room starts, and the boss keeps fleeing while the exit door opens.
- The dizzy stars are placed per facing (`starsX`); a boss config without `starsX` centres them.

**`Boss` class** (`src/game/boss.js`), configured by `BOSSES.maugrim` in `config.js`

| Setting | Value |
|---|---|
| Collision box | 28×24 inside a 32×32 sprite |
| Health | 12 |
| Contact damage | 2 (one full heart) |
| Hurt flash | 0.35 s |
| Knockback | none |

**Pattern** (states)
1. **idle:** sits still until Lucy comes within `wakeRadius` (96 px). Waking turns on the health bar.
2. **stalk:** walks toward Lucy at `stalkSpeed` (30) for 1.5–2.5 s.
3. **windup:** faces Lucy and locks the charge direction toward her, rounded to the nearest of the four directions. It stays still and visibly shakes for 0.7 s (0.45 s in phase 2).
4. **charge:** runs in the locked direction at `chargeSpeed` (140, or 180 in phase 2) for up to 1.2 s.
   - Blocked by a wall: goes to **stunned** for 1.0 s, with stars drawn above his head.
   - Otherwise: goes to **recover** for 0.4 s.
   - Either way, then back to **stalk**.

**Phase 2**
- Starts when health is at or below half.

**Defeat**
- On defeat, Maugrim switches to **fleeing**. He runs away from Lucy, ignoring walls, and fades out over 0.8 s. He can't be hit and does no damage.
- Then he is removed. No gore.
- The hook `onBossDefeated(room, boss)` fires once, at the moment of defeat, before `onEnemiesCleared` is considered.
- Bosses drop no hearts by default.

**Health bar**
- Shown while a boss is awake: a dark strip just under the HUD with the boss's name and a red bar.

**Sprites**
- `maugrim_{down,up,right}_{0,1}` (32×32), with `left` mirrored from `right`.
- `stars` (8×8).
- Drawn and checked with the `drawing-sprites` skill.

**Death message**
- "The wolves got you! Try again..." becomes "Ouch! Try again...".

## 4. Room 1 rework (still a placeholder)

**Map:** 32×22 (2×2 screens).

| Area | What's there |
|---|---|
| Top-left screen | The wardrobe, the lamp-post on the path, and Mr. Tumnus. |
| Along the path south | The sword. |
| Top-right corner | The bow, in a nook behind trees reached through one gap. |
| Woods | 4–5 wolves spread around. |
| Bottom-right screen | The gate, guarded by Maugrim (asleep until Lucy comes close). |

**Story beats**
- Lucy's intro line plays as before.
- Tumnus warns about Maugrim and hints that a sword lies along the path.
- On `onBossDefeated`, Lucy says Maugrim ran off, and a key pickup spawns where he stood.
- The gate works as before.
- Clearing the wolves no longer gives the key.

`PLAYTEST.md`'s Room 1 section and the Room 1 completion test are rewritten to match.

## Files

| File | Change |
|---|---|
| `src/config.js` | `SCREEN_*`, `MAP_MAX`, `WEAPONS`, `WEAPON_ORDER`, `BOSSES.maugrim`, `BOSS_BAR`. Arrow settings live in `WEAPONS.bow`. |
| `src/game/camera.js` | New: `cameraFor`. |
| `src/game/projectiles.js` | New: `Arrow`. |
| `src/game/boss.js` | New: `Boss`. |
| `src/game/enemies.js` | `ENEMY_TYPES` registry. |
| `src/game/roomdef.js` | Map size rules, registry-driven types, footprints. |
| `src/game/room.js` | Size, arrows, weapon hits, registry spawn, `giveWeapon`, `onBossDefeated`. |
| `src/game/player.js` | Weapons, attack, switch, shot. |
| `src/game/items.js` | Weapon pickups. |
| `src/game/roomview.js` | Camera, culling, generic enemy drawing, weapon/arrow/boss drawing. |
| `src/game/hud.js` | Weapon icon, boss bar. |
| `src/game/scenes/play.js` | Camera, clip, loadout, save, death text, `canSwitchWeapon`. |
| `src/game/scenes/title.js`, `victory.js` | Hints, loadout reset on new game. |
| `src/engine/renderer.js` | `withClip`. |
| `src/engine/input.js` | `KeyQ`, `TouchSwap`. |
| `src/engine/touch.js` | Attack/Swap buttons, `setSwapVisible`. |
| `src/engine/save.js` | Loadout fields. |
| `src/main.js` | Loadout on the game context; swap visibility. |
| `src/art/*` | Dagger, bow, arrow, weapon icons, Maugrim, stars. |
| `src/rooms/room1-lantern-waste.js` | Rework. |
| `index.html` | Attack/Swap markup, `MODULES` additions, `VERSION` bump. |
| Docs | Engine spec, CLAUDE.md, README, PLAYTEST, and the `drawing-sprites` skill's size table (32×32 bosses). |

## Testing

**Node tests**
- `cameraFor`: centring, clamping at all four edges, one-screen maps, rounding.
- Validation: big maps, ragged rows, too-big maps, 2×2 footprints on solid tiles or past the edge.
- Each weapon's hitbox, damage, timing and cooldown, and switching rules. Attack time is shorter than wolf hurt time.
- Arrows: travel, stopping on walls and the map edge, hitting enemies, one hit per arrow.
- Pickups, `giveWeapon`, the loadout across rooms and deaths, and save/load including old saves.
- Every boss state transition: wake, wind-up direction, charge stops at walls, stun, phase 2, defeat, flee, and the hook firing once.
- The registry drives spawning and validation.
- Room 1: a scripted completion test (pick up the sword, beat Maugrim, take the key, exit).

**Browser (headless Chrome)**
- Scrolling in all four directions.
- No HUD overdraw.
- Every weapon, with keyboard and with touch.
- Maugrim's whole fight.
- Screenshots reviewed.

**Real device**
- A pass on a phone using the new `PLAYTEST.md` items.

## Build order (each phase is playable)

1. **Big maps:** config, validation, camera, clipping and culling. Room 1's map grows to 32×22 with its current story (Tumnus gives the key after the wolves).
2. **Weapons:** dagger, sword and bow; pickups; switching (keyboard and touch); HUD; loadout and save. Sword and bow pickups are placed in Room 1.
3. **Bosses:** enemy registry, `Boss`, Maugrim sprites and health bar, `onBossDefeated`. Room 1's story is reworked around Maugrim.
