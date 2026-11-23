# Narnia Game Engine — Design Spec

**Date:** 2026-11-22
**Status:** Draft for review

## Purpose

A simple browser-based, top-down action-adventure game (classic overhead
Zelda style) for a school project, themed on *The Lion, the Witch and the
Wardrobe*. The game has five levels; each level is a single room with an
entrance door and a locked exit door.

The kids' detailed level outline is not finished yet. This spec covers the
**engine** plus **Room 1** as a playable placeholder. Rooms 2–5 will be
added later as data files once the outline arrives.

## Scope

**In scope**
- Reusable engine: game loop, input, rendering, sprites, collision, scenes,
  save, dialogue, HUD.
- Core entity types: player, enemy (wolf), NPC, items (key, heart, sword, bow), doors.
- Room definition format and loader with validation.
- Room 1 (Lantern Waste) as a placeholder.
- Title screen and victory screen.
- In-code pixel-art sprites and a sprite preview page.
- Automated tests for non-rendering logic; manual playtest checklist.
- Static hosting on GitHub Pages.
- Cache-safe updates: one `VERSION` tag in `index.html` (applied to every module through an import map), so a browser loads each release as a whole.

**Out of scope (for now)**
- Rooms 2–5 content.
- Gamepad support.
- Sound and music.
- Multiple playable characters.

## Key Decisions

| Decision | Choice | Why |
|---|---|---|
| Tech | Plain HTML + JavaScript ES modules on `<canvas>`, no build step | Deploys to GitHub Pages as-is; nothing to install or rot; scope is small enough that a framework adds more than it saves. |
| Movement | Free (pixel) movement with tile-based wall collision | Matches classic Zelda feel; combat feels responsive. |
| Core loop | Explore + simple combat | Most Zelda-like and flexible for later rooms. |
| Art | 16×16 pixel art defined as strings in JS, scaled up crisply | No image files to manage; easy to edit and iterate. |
| Controls | Keyboard, plus on-screen touch controls on phones and tablets | Laptops/Chromebooks use the keyboard; touch (added later) lets the game run on phones and tablets too. |
| Room format | One JS module per room: ASCII map + entity list + hooks | Adding a room is mostly data entry; hooks allow per-room rules without engine changes. |

## Gameplay

### Screen
- Rooms are **16 × 11 tiles** (one screen) *or larger, up to 64 × 44*; each tile is **16 × 16 px**.
  The camera follows Lucy (clamped to the map, whole pixels), and the 256 × 176
  play area is clipped under the HUD, so nothing draws over it.
- Native resolution 256 × 176 for the room, plus a **16 px HUD strip** on
  top → 256 × 192 total. Scaled up by the largest integer factor (in device
  pixels) that fits the space left for the game, minimum 2×, with image smoothing
  off. That space is the whole window, or what the touch controls leave free.

### Controls
| Action | Keys | Touch |
|---|---|---|
| Move | Arrow keys or WASD | D-pad |
| Attack (current weapon) | Space | Attack button |
| Switch weapon | Q | Swap button (shown once Lucy has two or more weapons) |
| Interact / advance dialogue | E or Enter | Talk button |
| Start / confirm on title & victory screens | Space or Enter | Attack (or Talk) |
| New game (title screen only) | N | Talk, when there is a save to continue |

### Touch controls
- On-screen D-pad on the left and Attack/Talk buttons on the right (plus Swap, once Lucy has two weapons), as HTML
  elements beside the canvas (markup and layout in `index.html`). Landscape:
  D-pad | game | buttons. Portrait: game on top, controls below.
- Hidden until the device reports a coarse pointer or the screen is touched;
  then `<body>` gets the `touch` class and the game context's `touch` flag is
  set. Keyboard-only devices look unchanged.
- The D-pad follows the finger until it lifts: a dead zone in the middle
  (`TOUCH.deadZone` of the radius), then eight 45° sectors, so diagonals work
  and sliding between directions needs no lift. Multi-touch: move and swing at
  once.
- Touches feed the same `Input` as the keyboard via `Touch*` codes, so game
  logic doesn't know which was used. Only the title and victory screens check
  the `touch` flag, to show touch wording ("Tap Attack to start").
- Taps never scroll, zoom, select text or open the long-press menu.

### Weapons
Lucy starts with the dagger and switches with Q (or the Swap button); the HUD
shows the held weapon's icon. Arrows are unlimited.

| Weapon | Kind | Damage | Notes |
|---|---|---|---|
| Dagger | melee | 1 | short and quick; Lucy's starting weapon |
| Sword | melee | 2 | reaches further; one hit per wolf |
| Bow | ranged | 1 | arrows stop at walls and enemies and hit once |

Numbers live in `WEAPONS` in `src/config.js`. `sword` and `bow` are pickup
entity types; touching one calls `room.giveWeapon(kind)`, which adds it and
equips it. The loadout carries between rooms and is saved as
`{ roomIndex, weapons, weapon }`. Losing all hearts restores the weapons Lucy
entered the room with, so anything picked up in the failed attempt is put back.

### Player (Lucy)
- Moves in 4 directions at a fixed speed; diagonal input allowed, normalized
  so diagonal is not faster. Facing direction follows the last movement input.
- Attack on Space with the held weapon (see Weapons). Each weapon has its own
  `attackTime` and cooldown (in `WEAPONS`); a melee swing is a short-lived
  hitbox in front of Lucy in the facing direction. Lucy can't move while attacking.
- **Health:** starts with 3 hearts (6 half-heart units). Enemy contact deals
  half a heart.
- On hit: knockback away from the source, then **~1 s invulnerability**
  (sprite flickers).
- **Death:** at 0 health, a gentle "Ouch! Try again..." shows and the current
  room restarts from its initial state with full health (bosses asleep and at
  full health again). No lives counter.

### Enemies
- Enemy types are small reusable behavior definitions, registered in
  `ENEMY_TYPES` in `src/game/enemies.js`. Each entry gives a `create(col, row, rng)`
  factory, a tile `footprint` (`{ cols, rows }`, from the entity's x, y rightwards
  and down; every covered tile must be open floor), a `heartDropChance` and a `boss`
  flag. A new enemy is a class + sprites + one registry line, and it becomes a
  valid room entity type automatically.
- **Enemy contract:** `x, y, w, h`, `health`, `damage`, `hurt(amount, fromX, fromY)`
  (returns true if the hit landed), `update(dt, player, isSolidAt)`, `center()`,
  `sprites()` (a list of `{ name, x, y, alpha }` the room view draws, so enemies
  draw themselves), `defeated` (beaten but possibly still on screen, e.g. fleeing:
  it can't be hit and does no damage and no longer counts as remaining) and `dead`
  (finished: removed from the room).
- **Wolf** (the Witch's secret police): wanders randomly; switches to
  chasing when the player is within a radius; 2 hits to defeat (with the
  dagger); brief knockback when hit.
- Defeated wolves have a chance to drop a heart pickup (restores 1 heart).

### Bosses
A boss is an enemy (`boss: true` in `ENEMY_TYPES`) built on the generic `Boss`
class in `src/game/boss.js`; each boss is a `BOSSES` entry in `src/config.js`
(health, damage, box, timings, speeds) plus 32×32 sprites in `src/art/bosses.js`.

States: `idle` → (Lucy within `wakeRadius`) `stalk` → `windup` (shakes) →
`charge` (straight line, in the direction faced at wind-up) → `stunned` (the
charge hit a wall: stars, stands still) or `recover` (the charge ran out) → `stalk`.
At half health or less (phase 2) the wind-up is shorter and the charge faster.
At 0 health the boss is `defeated`: it runs away from Lucy, fading out, then is
removed (`dead`). Defeat calls `onBossDefeated` instead of the heart drop.

Rulings:
- A hit also wakes a sleeping boss (so an arrow from afar starts the fight).
- A boss's `hurt` ignores knockback; it just flashes (`hurtTime`, also its
  short invulnerability).
- Touching a boss costs a full heart; a fleeing boss does no damage.
- Lucy's line after a boss falls waits until he has run off (`room.enemyFleeing()`), so the player sees him fade away first.

| Boss | Health | Footprint | Notes |
|---|---|---|---|
| Maugrim | 12 | 2×2 tiles | Wolf captain; guards the gate in Room 1 |

While a boss is awake the HUD shows a **boss bar**: a dark strip under the HUD
row (`BOSS_BAR`) with the boss's name and a red health bar. It disappears when
the boss is defeated. `room.activeBoss()` returns the awake boss, or null.

### NPCs
- Stand still, face toward the player when nearby.
- When the player is adjacent and presses E, open dialogue.
- Dialogue lines can be changed at runtime by room hooks; an `onDone`
  callback fires when a dialogue finishes.

### Items
- **Key:** one per room. Picked up by touching it (or given directly by a
  hook). Shown in the HUD while held.
- **Heart:** restores 1 heart, capped at max health.

### Doors
- **Entrance:** where the player spawns when entering the room — on the
  first floor tile adjacent to the entrance tile, facing away from it. Not
  interactive.
- **Exit (locked):** always solid. If the player touches it while holding
  the room's key, the door shows its open sprite for a moment and the game
  transitions to the next room (the key is used up). After the last room,
  show the victory screen.

### Dialogue
- Box at the bottom of the screen with speaker name and text.
- Text appears with a typewriter effect; pressing E/Enter completes the
  current line instantly, or advances to the next line if complete.
- Gameplay (movement, enemies) pauses while dialogue is open.

### Scenes
- **Title:** game title, "Press Space to start". If a save exists, start
  from the saved room.
- **Play:** the active room.
- **Dialogue:** overlay on top of Play.
- **Victory:** shown after finishing the final room; option to play again
  (clears save).

### Save
- `{ roomIndex, weapons, weapon }` is saved to `localStorage` on entering each
  room. Wrapped in try/catch; if storage is unavailable, the game still
  runs, it just won't remember progress.

## Room 1 — Lantern Waste (placeholder)

- Snowy wood. Entrance is the **wardrobe**; the **lamp-post** stands near
  the middle. Trees and rocks form walls and obstacles.
- **Mr. Tumnus** stands near the lamp-post. Initial dialogue warns Lucy that
  the White Witch's wolves are about.
- **Five wolves** patrol the room.
- **Maugrim**, the wolf captain (a 2×2 boss), sleeps at (22,17) by the gate.
- A **sword** lies on the path at (15,10) and a **bow** is hidden in a tree nook at (29,2),
  entered from the left through the gap at (26,2).
- Tumnus warns about Maugrim and the sword on the path.
- Clearing the wolves gives nothing. Defeating Maugrim (`onBossDefeated`)
  drops the key where he stood, Lucy says he ran away, and Tumnus's dialogue changes.
- Touching the exit with the key moves on to the next room (or the victory
  screen while Room 1 is the only room).

This will be replaced by the kids' version once the outline is ready.

## Architecture

```
index.html                     page shell, boot-error fallback, touch controls, version tag
                               (VERSION + MODULES → import map, loads src/main.js?v=VERSION)
sprites.html                   sprite preview page
.gitignore
src/
  config.js                    all tunable numbers
  main.js                      boot, content checks, fixed-timestep loop, game context
  engine/
    collision.js               overlaps, boxHitsSolid, moveAndSlide (+ corner nudge)
    input.js                   Input (key→action state), attachKeyboard (DOM)
    touch.js                   TOUCH_CODES, dpadDirections, attachTouch (DOM: on-screen controls)
    sprites.js                 parseSprite, flipH, flipV, resolveSprite, createSpriteCache (DOM)
    text.js                    wrapText
    scenes.js                  SceneStack
    save.js                    createSave (localStorage, safe)
    renderer.js                Renderer (canvas, scaling, sprite/rect/text, error screen)
  game/
    direction.js               DIRS, facingFromVector, chooseFacing
    roomdef.js                 DEFAULT_LEGEND, ENTITY_TYPES, validateRoomDef, parseRoomDef, RoomError, legendFor
    player.js                  Player
    enemies.js                 Wolf, ENEMY_TYPES registry
    boss.js                    Boss (generic charge-pattern boss)
    npc.js                     Npc
    items.js                   Pickup (key, heart, sword, bow)
    loadout.js                 starting loadout, sanitising a saved loadout
    projectiles.js             arrows (fly, stop at walls and enemies, hit once)
    room.js                    Room runtime (entities, combat, hooks, exit)
    dialogue.js                paginate, DialogueScene
    hud.js                     heartStates, drawHud
    roomview.js                drawRoom
    camera.js                  cameraFor
    scenes/title.js            TitleScene
    scenes/play.js             PlayScene
    scenes/victory.js          VictoryScene
  art/
    palette.js                 PALETTE (shared colors)
    tiles.js                   TILE_SPRITES
    characters.js              CHARACTER_SPRITES
    items.js                   ITEM_SPRITES (hearts, key, sword, dagger, bow, arrows, 8×8 weapon icons, stars)
    bosses.js                  BOSS_SPRITES (32×32 bosses: Maugrim)
    index.js                   SPRITES, PALETTE, SPRITE_GROUPS
  rooms/
    index.js                   ROOMS (play order)
    room1-lantern-waste.js
tests/
  helpers.js                   shared fixtures (not a test file)
  *.test.js
README.md
PLAYTEST.md
```

### Separation rule
Only `engine/renderer.js`, `engine/sprites.js` and `engine/touch.js` touch the
canvas/DOM; `engine/input.js` touches keyboard events and `engine/touch.js`
touch/pointer events. All game logic (collision, player,
enemies, room rules, validation) is plain JS operating on plain data, so it
can be tested in Node without a browser.

### Frame data flow
1. `input` snapshot for this frame.
2. Top scene `update(dt)`. For Play: room updates entities → entities read
   input, move via `collision.moveAndSlide`, check overlaps (the attack
   hitbox and arrows vs. enemies, enemies vs. player, player vs. items/doors;
   `defeated` enemies can't be hit and do no damage) → room checks hook
   conditions (e.g., enemies cleared).
3. Render: tiles → entities sorted by y → HUD → overlays (dialogue).
4. `input` clears per-frame "pressed" state.

### Room definition format

```js
export default {
  id: "lantern-waste",
  name: "Lantern Waste",
  map: [            // 11–44 rows × 16–64 columns, all rows the same length
    "TTTTTTTWTTTTTTTT",
    "T..............T",
    // ...
    "TTTTTTTXTTTTTTTT",
  ],
  legend: {         // optional per-room additions to the default legend
  },
  entities: [
    { type: "npc", id: "tumnus", sprite: "tumnus", x: 10, y: 4,
      dialogue: ["Good evening, Daughter of Eve!", "..."] },
    { type: "wolf", x: 3, y: 7 },
    { type: "wolf", x: 12, y: 8 },
    { type: "maugrim", x: 22, y: 17 },   // 2×2 tiles from x, y
  ],
  hooks: {
    onEnter(room) {},
    onBossDefeated(room, boss) {          // e.g. room.dropItem("key", boss.center().x, boss.center().y)
    },
    onEnemiesCleared(room) {
      room.npc("tumnus")
        .setDialogue(["You did it! Take this key."])
        .onDone(() => room.giveKey());
    },
  },
};
```

**Default tile legend** (extendable per room):

| Char | Tile | Solid |
|---|---|---|
| `.` | snow (floor) | no |
| `,` | path (floor) | no |
| `T` | tree | yes |
| `R` | rock | yes |
| `L` | lamp-post | yes |
| `W` | wardrobe — entrance | yes |
| `X` | exit door (locked) | yes |

Entity positions are in tile coordinates.

**Room API available to hooks:** `room.npc(id)`, `room.giveKey()`,
`room.spawn(entityDef)`, `room.enemiesRemaining()`, `room.player`,
`room.say(speaker, lines)`, `room.giveWeapon(kind)`,
`room.dropItem(kind, x, y)` (a pickup centred on pixel x, y), `room.activeBoss()`. New engine capabilities needed by later rooms
are added here or as new entity types.

### Validation (on room load)
- Map is 11–44 strings of 16–64 characters, all the same length.
- Every character is in the legend.
- Exactly one entrance and exactly one exit.
- Entity types are known (`npc`, `key`, `heart`, `sword`, `bow`, `wolf`, `maugrim`); entity positions are inside the map and every tile an
  entity covers (2×2 for `maugrim`) is not solid.

A failure stops the game and draws a readable error message on the canvas
(and logs to the console) instead of a blank screen.

## Art

- Sprites are arrays of strings, one character per pixel, with a per-sprite
  palette mapping characters to colors (`.` = transparent).
- Characters: 4 directions × 2 walk frames (left may mirror right).
- `sprites.js` renders each sprite once to an offscreen canvas and caches it.
- **Sprite preview page** (`sprites.html`): renders every tile, character,
  and item scaled up with labels, for iteration and for reviewing art with
  the kids.
- Kids may later design sprites on 16×16 graph paper or in a pixel editor;
  these are converted to the string format by hand.

## Testing

**Automated** — Node's built-in test runner (`node --test`), no npm
dependencies. Run with `source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && node --test`.
- Collision: AABB overlap; move-and-slide along walls; no corner sticking.
- Room validation: bad size, unknown char, missing/duplicate entrance or
  exit, entity on a solid tile.
- Sprite parsing: dimensions and palette lookup (parsing separated from
  canvas drawing).
- Player: damage, invulnerability window, knockback, death → room reset.
- Enemies: take damage, die after 2 hits, removed from room.
- Room flow: clearing enemies fires `onEnemiesCleared`; touching the
  exit while holding the key advances to the next room; touching it without
  the key does nothing.

**Manual** — `PLAYTEST.md` checklist per room: walk every wall, fight every
enemy, die once, complete the room, refresh mid-room to confirm save. The
game is also run in a real browser and checked visually via screenshots
before any work is called done.

## Running & Deployment

- **Local:** `python3 -m http.server` in the project root, then open
  `http://localhost:8000` (ES modules don't load from `file://`).
- **Deploy:** push to GitHub; Settings → Pages → Deploy from branch `main`,
  folder `/ (root)`. No build step. All asset/module paths are relative so
  the game works under `username.github.io/<repo>/`.

## Adding a Room (future workflow)

1. Copy `src/rooms/room1-lantern-waste.js` to `roomN-<name>.js`.
2. Edit the map, entities, and hooks.
3. Add any new sprites to `src/art/` and check them in `sprites.html`.
4. Add the room to `src/rooms/index.js`, and its file to `MODULES` in `index.html`.
5. Add a section to `PLAYTEST.md` and play through it.
