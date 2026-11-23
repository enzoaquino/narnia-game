# Big Maps, Weapons and Bosses Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rooms larger than the screen with a following camera, three weapons (dagger, sword, bow) that Lucy finds and switches between, and a generic boss (placeholder Maugrim) — all shown off in a reworked Room 1.

**Architecture:** Pure-logic modules (camera math, weapons on the player, arrows, a boss state machine, an enemy-type registry) tested in Node; the renderer gains one clipping helper; drawing stays in `roomview.js`/`hud.js`. Built in three playable phases.

**Tech Stack:** Plain JavaScript ES modules, `<canvas>`, Node's built-in test runner. No build step, no dependencies.

**Spec:** `docs/superpowers/specs/2026-11-23-big-maps-weapons-boss-design.md` (this work), extending `docs/superpowers/specs/2026-11-22-narnia-engine-design.md` (engine spec, source of truth — updated as each phase lands).

## Global Constraints

- No build step, no npm dependencies, no `package.json`. Relative paths only. No external runtime requests.
- Only `src/engine/renderer.js`, `src/engine/sprites.js` and `src/engine/touch.js` touch the canvas/DOM; only `src/engine/input.js` touches keyboard events; only `touch.js` touches pointer events. Game logic stays plain JS testable in Node.
- Tunable numbers live in `src/config.js`.
- Every new `.js` file under `src/` must be added to `MODULES` in `index.html` in the same task (`tests/imports.test.js` fails otherwise).
- Bump `VERSION` in `index.html` (`2026-11-23b`, `c`, `d` …) in the last task of each phase (changes players will see).
- Kid-appropriate: no gore; defeated enemies vanish or run away.
- Rooms 2–5 are not invented. Room 1 stays a placeholder.
- Test command (Node via nvm, not on PATH): `source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && node --test` (never a bare directory argument). One file: `... && node --test tests/camera.test.js`.
- New or changed sprites: use the `drawing-sprites` project skill (`.claude/skills/drawing-sprites/SKILL.md`) and its `preview.mjs`; look at the PNGs.
- Browser checks: headless Chrome (`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new`) driven over CDP (Node 24 has `fetch` and `WebSocket`); serve with `python3 -m http.server <port>`; read screenshots. Scratch files go in the session scratchpad, never in the repo.
- Commit after each task (`git commit` ending with a `Co-Authored-By:` trailer naming your model). Never push or add a remote.

## File Map

| File | Responsibility | Tasks |
|---|---|---|
| `src/config.js` | `SCREEN_COLS/ROWS`, `MAP_MAX`, `PLAY_HEIGHT`, `WEAPONS`, `WEAPON_ORDER`, `STARTING_WEAPON`, `BOSSES`, `BOSS_BAR` | 1, 5, 13 |
| `src/game/roomdef.js` | map size rules; entity types from item list + enemy registry; footprints | 1, 7, 11, 13 |
| `src/game/camera.js` (new) | `cameraFor` | 2 |
| `src/engine/renderer.js` | `withClip` | 2 |
| `src/game/roomview.js` | camera offset, culling, weapon/arrow drawing, generic enemy drawing | 2, 5, 6, 11 |
| `src/game/scenes/play.js` | camera, clip, loadout, save, `canSwitchWeapon`, death text | 2, 8, 14 |
| `src/game/room.js` | size, weapon damage, arrows, weapon pickups, `giveWeapon`, `dropItem`, registry spawn, boss defeat hook | 1, 5, 6, 7, 11, 14 |
| `src/game/player.js` | weapons, attack, switch, shots, loadout | 5, 8 |
| `src/game/projectiles.js` (new) | `Arrow` | 6 |
| `src/game/items.js` | weapon pickups | 7 |
| `src/game/hud.js` | weapon icon, boss bar | 7, 14 |
| `src/game/loadout.js` (new) | `defaultLoadout`, `cleanLoadout` | 8 |
| `src/engine/save.js` | keep extra fields | 8 |
| `src/game/scenes/title.js`, `victory.js` | loadout reset/restore, hint text | 8, 9 |
| `src/engine/input.js` | `KeyQ`, `TouchAttack`, `TouchSwap` | 5, 9 |
| `src/engine/touch.js` | Attack/Swap buttons, `setSwapVisible` | 9 |
| `src/main.js` | loadout on game context, swap visibility | 8, 9 |
| `src/game/enemies.js` | `ENEMY_TYPES` registry, `Wolf.sprites()` | 11, 13 |
| `src/game/boss.js` (new) | `Boss` | 13 |
| `src/art/items.js`, `characters.js`, `index.js` | dagger, bow, arrow, icons, Maugrim, stars | 4, 12 |
| `src/rooms/room1-lantern-waste.js` | 32×22 map → pickups → Maugrim story | 3, 10, 15 |
| `index.html` | `MODULES`, `VERSION`, Attack/Swap markup + CSS | 2, 6, 8, 9, 10, 13, 15 |
| `.claude/skills/drawing-sprites/*` | 32×32 boss size | 12 |
| tests | per task | all |
| Docs (`CLAUDE.md`, `README.md`, `PLAYTEST.md`, engine spec) | phase wrap-ups | 3, 10, 15 |

---

# Phase 1 — Big maps

### Task 1: Map size rules and room dimensions

**Files:**
- Modify: `src/config.js`, `src/game/roomdef.js`, `src/game/room.js`
- Modify tests: `tests/helpers.js`, `tests/roomdef.test.js`, `tests/room.test.js`

**Interfaces:**
- Produces: `SCREEN_COLS = 16`, `SCREEN_ROWS = 11`, `MAP_MAX = { cols: 64, rows: 44 }`, `PLAY_HEIGHT = 176` in `config.js` (`ROOM_COLS`/`ROOM_ROWS` removed). `Room#cols`, `Room#rows`, `Room#width`, `Room#height`. Test helper `bigMap(cols, rows)`.

- [ ] **Step 1: Add the test helper** — append to `tests/helpers.js`:

```js
/** A valid map of any size: tree border, entrance at (2, 0), exit at (3, rows - 1), snow inside. */
export function bigMap(cols, rows) {
  return Array.from({ length: rows }, (_, r) => {
    if (r === 0) return 'TTW' + 'T'.repeat(cols - 3);
    if (r === rows - 1) return 'TTTX' + 'T'.repeat(cols - 4);
    return 'T' + '.'.repeat(cols - 2) + 'T';
  });
}
```

- [ ] **Step 2: Write failing tests** — in `tests/roomdef.test.js` replace the two size tests (`the map must have 11 rows`, `each row must have 16 characters`) with:

```js
test('the map must have 11 to 44 rows', () => {
  assert.match(validateRoomDef(testRoomDef({ map: TEST_MAP.slice(1) })).join(), /must have 11 to 44 rows \(found 10\)/);
  assert.match(validateRoomDef(testRoomDef({ map: bigMap(16, 45) })).join(), /must have 11 to 44 rows \(found 45\)/);
});

test('rows must be 16 to 64 characters and all the same length', () => {
  assert.match(validateRoomDef(testRoomDef({ map: withRow(TEST_MAP, 3, 'T...T') })).join(), /row 3 must have 16 characters like row 0 \(found 5\)/);
  assert.match(validateRoomDef(testRoomDef({ map: bigMap(65, 11) })).join(), /16 to 64 characters \(row 0 has 65\)/);
  assert.match(validateRoomDef(testRoomDef({ map: bigMap(15, 11) })).join(), /16 to 64 characters \(row 0 has 15\)/);
});

test('maps bigger than the screen are valid', () => {
  assert.deepEqual(validateRoomDef(testRoomDef({ map: bigMap(32, 22) })), []);
  assert.deepEqual(validateRoomDef(testRoomDef({ map: bigMap(64, 44) })), []);
});

test('entity positions are checked against the real map size', () => {
  const map = bigMap(32, 22);
  assert.deepEqual(validateRoomDef(testRoomDef({ map, entities: [{ type: 'wolf', x: 30, y: 20 }] })), []);
  assert.match(validateRoomDef(testRoomDef({ map, entities: [{ type: 'wolf', x: 32, y: 5 }] })).join(), /outside the map/);
  assert.match(validateRoomDef(testRoomDef({ map, entities: [{ type: 'wolf', x: 5, y: 22 }] })).join(), /outside the map/);
});
```

Add `bigMap` to the helpers import in that file. In `tests/room.test.js` add (and import `bigMap`):

```js
test('a room knows its size in tiles and pixels', () => {
  const small = new Room(testRoomDef());
  assert.deepEqual([small.cols, small.rows, small.width, small.height], [16, 11, 256, 176]);
  const big = new Room(testRoomDef({ map: bigMap(40, 30) }));
  assert.deepEqual([big.cols, big.rows, big.width, big.height], [40, 30, 640, 480]);
  assert.equal(big.isSolidAt(38, 5), false);
  assert.equal(big.isSolidAt(39, 5), true);
  assert.equal(big.isSolidAt(40, 5), true);
});
```

- [ ] **Step 3: Run, confirm the new tests fail** — `node --test tests/roomdef.test.js tests/room.test.js` (with the nvm prefix).

- [ ] **Step 4: Implement.** In `src/config.js` replace the `ROOM_COLS`/`ROOM_ROWS`/`VIEW_*` lines with:

```js
export const SCREEN_COLS = 16; // one screen of map; also the smallest map
export const SCREEN_ROWS = 11;
export const MAP_MAX = { cols: 64, rows: 44 }; // biggest map a room may use
export const VIEW_WIDTH = TILE * SCREEN_COLS; // 256
export const PLAY_HEIGHT = TILE * SCREEN_ROWS; // 176: the scrolling play area below the HUD
export const VIEW_HEIGHT = PLAY_HEIGHT + HUD_HEIGHT; // 192
```

(`HUD_HEIGHT` must be declared above these lines; move it if needed.) In `src/game/roomdef.js` change the import to `import { SCREEN_COLS, SCREEN_ROWS, MAP_MAX } from '../config.js';` and replace the size checks at the top of `validateRoomDef` with:

```js
  const errors = [];
  const { map } = def;
  const rowCount = Array.isArray(map) ? map.length : 0;
  if (!Array.isArray(map) || rowCount < SCREEN_ROWS || rowCount > MAP_MAX.rows) {
    errors.push(`map must have ${SCREEN_ROWS} to ${MAP_MAX.rows} rows (found ${Array.isArray(map) ? map.length : 'none'})`);
    return errors;
  }
  const width = typeof map[0] === 'string' ? map[0].length : 0;
  if (width < SCREEN_COLS || width > MAP_MAX.cols) {
    errors.push(`map rows must have ${SCREEN_COLS} to ${MAP_MAX.cols} characters (row 0 has ${width})`);
    return errors;
  }
  map.forEach((row, r) => {
    if (typeof row !== 'string' || row.length !== width) {
      errors.push(`row ${r} must have ${width} characters like row 0 (found ${row?.length ?? 0})`);
    }
  });
  if (errors.length) return errors;
```

and the entity bounds line with:

```js
    const inside = Number.isInteger(e.x) && Number.isInteger(e.y) && e.x >= 0 && e.x < width && e.y >= 0 && e.y < rowCount;
```

In `src/game/room.js`, after `this.exit = grid.exit;` add:

```js
    this.rows = this.tiles.length;
    this.cols = this.tiles[0].length;
    this.width = this.cols * TILE;
    this.height = this.rows * TILE;
```

- [ ] **Step 5: Run the full suite; all pass.** `grep -rn "ROOM_COLS\|ROOM_ROWS" src tests` returns nothing.

- [ ] **Step 6: Commit** — `git add -A src tests && git commit -m "feat: allow maps from one screen up to 64x44 tiles"`.

### Task 2: Camera, clipping and culled drawing

**Files:**
- Create: `src/game/camera.js`, `tests/camera.test.js`, `tests/roomview.test.js`
- Modify: `src/engine/renderer.js`, `src/game/roomview.js`, `src/game/scenes/play.js`, `index.html` (`MODULES`), `tests/scenes-game.test.js`

**Interfaces:**
- Consumes: `Room#width/height/cols/rows` (Task 1), `PLAY_HEIGHT`, `VIEW_WIDTH`.
- Produces: `cameraFor(focusX, focusY, mapW, mapH, viewW, viewH) → {x, y}`; `Renderer#withClip(x, y, w, h, draw)`; `drawRoom(r, room, camera = {x: 0, y: 0})`; `PlayScene#camera()`.

- [ ] **Step 1: Failing camera tests** — `tests/camera.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraFor } from '../src/game/camera.js';

const V = [256, 176];

test('a one-screen map never scrolls', () => {
  assert.deepEqual(cameraFor(10, 10, 256, 176, ...V), { x: 0, y: 0 });
  assert.deepEqual(cameraFor(250, 170, 256, 176, ...V), { x: 0, y: 0 });
});

test('the camera centres on the focus point', () => {
  assert.deepEqual(cameraFor(320, 240, 640, 480, ...V), { x: 192, y: 152 });
});

test('the camera stops at every map edge', () => {
  assert.deepEqual(cameraFor(5, 5, 640, 480, ...V), { x: 0, y: 0 });
  assert.deepEqual(cameraFor(635, 475, 640, 480, ...V), { x: 384, y: 304 });
  assert.deepEqual(cameraFor(5, 475, 640, 480, ...V), { x: 0, y: 304 });
  assert.deepEqual(cameraFor(635, 5, 640, 480, ...V), { x: 384, y: 0 });
});

test('the camera moves in whole pixels', () => {
  const c = cameraFor(300.6, 200.4, 640, 480, ...V);
  assert.equal(c.x, Math.round(300.6 - 128));
  assert.equal(c.y, Math.round(200.4 - 88));
});
```

- [ ] **Step 2: Failing view tests** — `tests/roomview.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawRoom } from '../src/game/roomview.js';
import { Room } from '../src/game/room.js';
import { testRoomDef, bigMap } from './helpers.js';

function fakeRenderer() {
  const calls = [];
  const offsets = [];
  return {
    calls,
    offsets,
    sprite: (name, x, y) => calls.push({ name, x, y }),
    withOffset: (dx, dy, draw) => { offsets.push([dx, dy]); draw(); },
  };
}

test('only the tiles in view are drawn, shifted by the camera', () => {
  const room = new Room(testRoomDef({ map: bigMap(40, 30) }));
  const r = fakeRenderer();
  drawRoom(r, room, { x: 160, y: 96 });
  assert.deepEqual(r.offsets, [[-160, -96]]);
  const snow = r.calls.filter((c) => c.name === 'snow');
  assert.equal(snow.length, 16 * 11);
  assert.equal(Math.min(...snow.map((c) => c.x)), 160);
  assert.equal(Math.max(...snow.map((c) => c.x)), 400);
  assert.equal(Math.min(...snow.map((c) => c.y)), 96);
  assert.equal(Math.max(...snow.map((c) => c.y)), 256);
});

test('a camera between tiles draws the partly visible tiles too', () => {
  const room = new Room(testRoomDef({ map: bigMap(40, 30) }));
  const r = fakeRenderer();
  drawRoom(r, room, { x: 8, y: 8 });
  assert.equal(r.calls.filter((c) => c.name === 'snow').length, 17 * 12);
});

test('enemies far outside the view are not drawn', () => {
  const room = new Room(testRoomDef({
    map: bigMap(40, 30),
    entities: [{ type: 'wolf', x: 5, y: 5 }, { type: 'wolf', x: 35, y: 25 }],
  }));
  const r = fakeRenderer();
  drawRoom(r, room, { x: 0, y: 0 });
  assert.equal(r.calls.filter((c) => c.name.startsWith('wolf_')).length, 1);
});

test('without a camera the whole one-screen room is drawn at 0,0', () => {
  const room = new Room(testRoomDef());
  const r = fakeRenderer();
  drawRoom(r, room);
  assert.deepEqual(r.offsets, [[0, 0]]);
  assert.equal(r.calls.filter((c) => c.name === 'snow').length, 16 * 11);
});
```

In `tests/scenes-game.test.js` add (import `bigMap`):

```js
test('the play scene camera follows Lucy on big maps', () => {
  const game = fakeGame({ rooms: [testRoomDef({ map: bigMap(40, 30) })] });
  const play = new PlayScene(game, 0);
  assert.deepEqual(play.camera(), { x: 0, y: 0 });
  const p = play.room.player;
  p.x = 320 - p.w / 2;
  p.y = 240 - p.h / 2;
  assert.deepEqual(play.camera(), { x: 192, y: 152 });
});
```

- [ ] **Step 3: Run; confirm failures.**

- [ ] **Step 4: Implement** `src/game/camera.js`:

```js
// Where the view's top-left corner sits in the world: centred on a focus point,
// never showing past the map edges, in whole pixels so the art stays crisp.
export function cameraFor(focusX, focusY, mapW, mapH, viewW, viewH) {
  return { x: axis(focusX, mapW, viewW), y: axis(focusY, mapH, viewH) };
}

function axis(focus, map, view) {
  if (map <= view) return 0;
  return Math.round(Math.min(Math.max(focus - view / 2, 0), map - view));
}
```

Add to `Renderer` (after `withOffset`):

```js
  /** Draw with everything outside the rectangle cut off (e.g. the play area under the HUD). */
  withClip(x, y, w, h, draw) {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(x, y, w, h);
    this.ctx.clip();
    try {
      draw();
    } finally {
      this.ctx.restore();
    }
  }
```

Replace the top of `src/game/roomview.js` (imports and `drawRoom`) with:

```js
import { TILE, PLAYER, WOLF, VIEW_WIDTH, PLAY_HEIGHT } from '../config.js';
import { overlaps } from '../engine/collision.js';

/**
 * Draw the part of the room inside the view: tiles, then everything that moves,
 * back to front by the bottom of each box. `camera` is the view's top-left in world pixels.
 */
export function drawRoom(r, room, camera = { x: 0, y: 0 }) {
  const c0 = Math.max(0, Math.floor(camera.x / TILE));
  const c1 = Math.min(room.cols - 1, Math.floor((camera.x + VIEW_WIDTH - 1) / TILE));
  const r0 = Math.max(0, Math.floor(camera.y / TILE));
  const r1 = Math.min(room.rows - 1, Math.floor((camera.y + PLAY_HEIGHT - 1) / TILE));
  // Sprites can stick out of their boxes, so keep things up to a tile outside the view.
  const view = { x: camera.x - TILE, y: camera.y - TILE, w: VIEW_WIDTH + 2 * TILE, h: PLAY_HEIGHT + 2 * TILE };
  const inView = (box) => overlaps(box, view);

  r.withOffset(-camera.x, -camera.y, () => {
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const tile = room.tiles[row][col];
        r.sprite('snow', col * TILE, row * TILE);
        if (tile !== 'snow') r.sprite(tile, col * TILE, row * TILE);
      }
    }

    const drawables = [
      ...room.pickups.filter(inView).map((i) => ({ bottom: i.y + i.h, draw: () => r.sprite(i.spriteName(), i.x, i.y) })),
      ...room.npcs.filter(inView).map((n) => ({ bottom: n.y + n.h, draw: () => r.sprite(n.spriteName(), n.x, n.y) })),
      ...room.enemies.filter(inView).map((e) => ({ bottom: e.y + e.h, draw: () => drawWolf(r, e) })),
      { bottom: room.player.y + room.player.h, draw: () => drawPlayer(r, room.player) },
    ];
    drawables.sort((a, b) => a.bottom - b.bottom).forEach((d) => d.draw());
  });
}
```

(keep `drawWolf` and `drawPlayer` below unchanged; `Npc`, `Pickup` and `Wolf` all have `x, y, w, h`, so `inView` works on them directly).

In `src/game/scenes/play.js`: import `PLAY_HEIGHT` from config and `cameraFor` from `../camera.js`; add the method and replace `render`:

```js
  /** The view's top-left corner in the world, following Lucy. */
  camera() {
    const c = this.room.player.center();
    return cameraFor(c.x, c.y, this.room.width, this.room.height, VIEW_WIDTH, PLAY_HEIGHT);
  }

  render(r) {
    r.clear('#000000');
    const camera = this.camera();
    r.withClip(0, HUD_HEIGHT, VIEW_WIDTH, PLAY_HEIGHT, () => {
      r.withOffset(0, HUD_HEIGHT, () => drawRoom(r, this.room, camera));
    });
    drawHud(r, this.room);
    if (this.deathTimer > 0) {
      r.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT, 'rgba(120, 0, 20, 0.45)');
      r.text('The wolves got you! Try again...', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 4, { align: 'center', bold: true });
    }
  }
```

Add `'game/camera.js',` to `MODULES` in `index.html` (keep the list sorted).

- [ ] **Step 5: Run the full suite; all pass.**

- [ ] **Step 6: Commit** — `git commit -m "feat: camera follows Lucy; draw only what is in view"`.

### Task 3: Room 1 on a 32×22 map; Phase 1 wrap-up

**Files:**
- Modify: `src/rooms/room1-lantern-waste.js`, `tests/rooms.test.js`, `PLAYTEST.md`, `CLAUDE.md`, `README.md`, engine spec, `index.html` (`VERSION`)

**Interfaces:** Room 1 keeps its story (Tumnus gives the key after the wolves). Later tasks place the sword at (15, 10), the bow at (29, 2) and Maugrim at (22, 17) — those tiles are open in this map.

- [ ] **Step 1: Update the completion test first** — in `tests/rooms.test.js`, `Lantern Waste can be completed`: expect `room.enemies.length` to be `5`; keep the Tumnus position (`p.x = 8 * TILE + 2; p.y = 4 * TILE + 2`); change the exit approach to the tile above the exit at (24, 21):

```js
  p.x = 24 * TILE + 2; // tile above the exit at (24, 21)
  p.y = 20 * TILE + 2;
```

Run it; it fails (3 enemies, exit elsewhere).

- [ ] **Step 2: Replace the room's map and wolves** in `src/rooms/room1-lantern-waste.js`. Update the header comment (32×22, two screens each way) and set:

```js
  map: [
    'TTTTTTTWTTTTTTTTTTTTTTTTTTTTTTTT', // 0
    'TTT....,..................T...TT', // 1
    'TT.....,....TT......T..........T', // 2
    'T..T...,..................T....T', // 3
    'T.....,L,.......TT........TTTTTT', // 4
    'T......,.......................T', // 5
    'T.R....,.....R.......T.........T', // 6
    'T......,...T...................T', // 7
    'T.T....,....................T..T', // 8
    'T......,.......................T', // 9
    'T......,,,,,,,,,,,,,,,,,,......T', // 10
    'T.......................,......T', // 11
    'T.................R.....,....T.T', // 12
    'T..............T......R.,......T', // 13
    'T...TT..................,......T', // 14
    'T........R.........T....,......T', // 15
    'T.......................,..T...T', // 16
    'T.........T.............,......T', // 17
    'T.................T.....,......T', // 18
    'T..T.........T..........,...R.TT', // 19
    'TT......................,....TTT', // 20
    'TTTTTTTTTTTTTTTTTTTTTTTTXTTTTTTT', // 21
  ],
```

Wolves: `{ type: 'wolf', x: 3, y: 6 }`, `{ x: 12, y: 4 }`, `{ x: 20, y: 7 }`, `{ x: 15, y: 16 }`, `{ x: 28, y: 13 }` (all `type: 'wolf'`). Tumnus stays at (9, 4). Update his last line to `'If you could chase them all away, I could show you the way on.'` and the onEnemiesCleared key line to `'Here, take this key. It opens the old gate far to the south-east.'`.

- [ ] **Step 3: Run the full suite; all pass.**

- [ ] **Step 4: Docs.**
  - Engine spec: in **Screen**, say rooms are 16×11 tiles *or larger, up to 64×44*, the camera follows Lucy (clamped, whole pixels) and the 256×176 play area is clipped under the HUD; in the room format section, maps are 11–44 strings of 16–64 characters, all the same length; add `camera.js  cameraFor` to the architecture tree; remove "Scrolling maps, multi-screen rooms" from Out of scope.
  - `CLAUDE.md` Architecture rules: "Grid: 16×16 px tiles; maps from 16×11 (one screen) up to 64×44 tiles; the camera follows Lucy; 16 px HUD on top (256×192 native) …"; Rooms: "The map is 11–44 strings of 16–64 characters (all the same length)".
  - `README.md` Add a room step 2: "11 to 44 rows of 16 to 64 characters, all the same length (one screen is 16×11; bigger maps scroll)".
  - `PLAYTEST.md` Room 1: replace the wall-walk line with "Walk to all four corners of the map: the view scrolls smoothly, stops at the map edges, never shows past them, and nothing draws over the HUD." Update "Three wolves" to "Five wolves".
- [ ] **Step 5: Bump** `VERSION` in `index.html` to `'2026-11-23b'`.

- [ ] **Step 6: Browser check** (scratch driver, not committed): serve the repo; headless Chrome 1280×800; start a game; hold right ~3 s, down ~3 s, left, up; screenshot after each; confirm the view scrolls, stops at edges (screenshots at the bottom-right show the gate), the HUD is never overdrawn, the console is clean. Repeat once with touch emulation (phone landscape 844×390) using the D-pad. Read every screenshot.

- [ ] **Step 7: Commit** — `git commit -m "feat: Lantern Waste grows to a 2x2-screen scrolling map"`.

---

# Phase 2 — Weapons

### Task 4: Weapon sprites (dagger, bow, arrow, icons)

**Files:**
- Modify: `src/art/items.js`, `tests/art.test.js`

**Interfaces:**
- Produces these sprites (exact names and sizes; later tasks draw them by name):

| Sprite | Size (w×h) | Notes |
|---|---|---|
| `dagger_up` | 6×9 | blade pointing up, small crossguard and handle at the bottom |
| `dagger_down` | — | `{ flipOf: 'dagger_up' }` |
| `dagger_right` | 9×6 | blade pointing right, handle on the left |
| `dagger_left` | — | `{ mirrorOf: 'dagger_right' }` |
| `bow_right` | 6×12 | bow held upright in front of Lucy facing right: wooden arc bulging right, string on the left |
| `bow_left` | — | `{ mirrorOf: 'bow_right' }` |
| `bow_up` | 12×6 | bow held flat above Lucy: arc bulging up, string along the bottom |
| `bow_down` | — | `{ flipOf: 'bow_up' }` |
| `arrow_right` | 8×3 | shaft with a steel tip on the right and a small fletching on the left |
| `arrow_left` | — | `{ mirrorOf: 'arrow_right' }` |
| `arrow_up` | 3×8 | tip at the top |
| `arrow_down` | — | `{ flipOf: 'arrow_up' }` |
| `icon_dagger`, `icon_sword`, `icon_bow` | 8×8 each | HUD / pickup icons, readable on the dark HUD *and* on snow; diagonal weapon silhouettes are fine |

Use shared palette letters (`R`/`r` steel, `w` shine, `n`/`N`/`o` wood, `Y`/`y` gold, `k` outline). Match the look of the existing `sword_*` sprites (blade `w`/`R` with `k` outline, gold `Y`/`y` guard, `n` grip). The dagger must read as clearly shorter than the sword.

- [ ] **Step 1: Failing test** — in `tests/art.test.js` extend `REQUIRED`:

```js
  '6x9': ['dagger_up', 'dagger_down'],
  '9x6': ['dagger_right', 'dagger_left'],
  '6x12': ['bow_right', 'bow_left'],
  '12x6': ['bow_up', 'bow_down'],
  '8x3': ['arrow_right', 'arrow_left'],
  '3x8': ['arrow_up', 'arrow_down'],
```

and add `'icon_dagger', 'icon_sword', 'icon_bow'` to the existing `'8x8'` list. Run `node --test tests/art.test.js`; the new entries fail.

- [ ] **Step 2: Draw the sprites** in `src/art/items.js` (`ITEM_SPRITES`, after the sword) following the `drawing-sprites` skill loop: render with `node .claude/skills/drawing-sprites/preview.mjs dagger_ bow_ arrow_ icon_ sword_ --out <scratchpad>/weapons.png`, read the PNG, fix, repeat until each reads as intended at game scale and the dagger/sword/bow icons are distinguishable at 8×8. The preview must print `sprites.html: ok`.

- [ ] **Step 3: Run the full suite; all pass.**

- [ ] **Step 4: Commit** — `git commit -m "art: dagger, bow, arrow and weapon icons"`. Report the final preview PNG path.

### Task 5: Weapons on the player and melee damage

**Files:**
- Create: `src/game/loadout.js`, `tests/loadout.test.js`
- Modify: `src/config.js`, `src/game/player.js`, `src/game/room.js`, `src/game/roomview.js`, `src/engine/input.js`, `index.html` (`MODULES`), `tests/player.test.js`, `tests/room.test.js`, `tests/roomview.test.js`, `tests/input.test.js`

**Interfaces:**
- Consumes: weapon sprites (Task 4).
- Produces: `WEAPONS`, `WEAPON_ORDER`, `STARTING_WEAPON` (config); `defaultLoadout() → {weapons, weapon}`, `cleanLoadout(data) → {weapons, weapon}` (loadout.js); `new Player(x, y, facing, loadout?)`, `Player.atTile(col, row, facing, loadout?)`, `Player#weapons`, `#weapon`, `#attacking`, `#attackBox()`, `#addWeapon(kind)`, `#switchWeapon()`, `#takeShot() → {facing, x, y} | null`; action `switchWeapon` (`KeyQ`); `heldWeaponSprite(player) → {name, x, y} | null` (roomview.js).

- [ ] **Step 1: Failing tests.**

`tests/loadout.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultLoadout, cleanLoadout } from '../src/game/loadout.js';

test('a new game starts with just the dagger', () => {
  assert.deepEqual(defaultLoadout(), { weapons: ['dagger'], weapon: 'dagger' });
});

test('cleanLoadout keeps known weapons in order and always has the dagger', () => {
  assert.deepEqual(cleanLoadout({ weapons: ['bow', 'spoon', 'sword', 'bow'], weapon: 'bow' }), { weapons: ['dagger', 'sword', 'bow'], weapon: 'bow' });
  assert.deepEqual(cleanLoadout({ weapons: ['sword'], weapon: 'bow' }), { weapons: ['dagger', 'sword'], weapon: 'dagger' });
  assert.deepEqual(cleanLoadout(undefined), defaultLoadout());
  assert.deepEqual(cleanLoadout({ roomIndex: 2 }), defaultLoadout()); // a save from before weapons existed
  assert.deepEqual(cleanLoadout({ weapons: 'sword' }), defaultLoadout());
});
```

In `tests/player.test.js` change the config import to `import { PLAYER, WEAPONS, WOLF, STEP, TILE } from '../src/config.js';` and replace the four sword tests (`pressing attack swings the sword…` through `the swing ends after swordTime…`) with:

```js
const armed = (weapons, weapon) => new Player(4 * TILE + 2, 3 * TILE + 2, 'down', { weapons, weapon });

test('Lucy starts with only the dagger', () => {
  const p = newPlayer();
  assert.deepEqual(p.weapons, ['dagger']);
  assert.equal(p.weapon, 'dagger');
});

test('pressing attack makes a melee hitbox in front of the player', () => {
  const p = newPlayer();
  p.facing = 'right';
  p.update(STEP, press('attack'), FIELD);
  assert.equal(p.attacking, true);
  const s = p.attackBox();
  assert.equal(s.x, p.x + p.w);
  assert.equal(s.w, WEAPONS.dagger.reach);
  assert.equal(s.h, WEAPONS.dagger.width);
});

test('the attack box sits on the facing side', () => {
  for (const [facing, check] of [
    ['up', (p, s) => s.y + s.h === p.y],
    ['down', (p, s) => s.y === p.y + p.h],
    ['left', (p, s) => s.x + s.w === p.x],
  ]) {
    const p = newPlayer();
    p.facing = facing;
    p.update(STEP, press('attack'), FIELD);
    assert.ok(check(p, p.attackBox()), facing);
  }
});

test('the player cannot move while attacking', () => {
  const p = newPlayer();
  p.update(STEP, press('attack'), FIELD);
  const x0 = p.x;
  run(5, () => p.update(STEP, hold('right'), FIELD));
  assert.equal(p.x, x0);
});

test('an attack lasts attackTime, then the cooldown blocks a new one', () => {
  const p = newPlayer();
  p.update(STEP, press('attack'), FIELD);
  run(Math.ceil(WEAPONS.dagger.attackTime / STEP) + 1, () => p.update(STEP, NONE, FIELD));
  assert.equal(p.attacking, false);
  assert.equal(p.attackBox(), null);
  p.update(STEP, press('attack'), FIELD);
  assert.equal(p.attacking, false, 'still cooling down');
  run(Math.ceil(WEAPONS.dagger.cooldown / STEP) + 1, () => p.update(STEP, NONE, FIELD));
  p.update(STEP, press('attack'), FIELD);
  assert.equal(p.attacking, true);
});

test('the sword reaches further than the dagger', () => {
  const p = armed(['dagger', 'sword'], 'sword');
  p.facing = 'right';
  p.update(STEP, press('attack'), FIELD);
  assert.equal(p.attackBox().w, WEAPONS.sword.reach);
  assert.ok(WEAPONS.sword.reach > WEAPONS.dagger.reach);
});

test('every melee attack is shorter than a wolf hurt flash (one swing, one hit)', () => {
  for (const [name, w] of Object.entries(WEAPONS)) {
    if (w.kind === 'melee') assert.ok(w.attackTime < WOLF.hurtTime, name);
  }
});

test('addWeapon keeps weapon order and equips the new one; one already owned changes nothing', () => {
  const p = newPlayer();
  p.addWeapon('bow');
  assert.deepEqual([p.weapons, p.weapon], [['dagger', 'bow'], 'bow']);
  p.addWeapon('sword');
  assert.deepEqual([p.weapons, p.weapon], [['dagger', 'sword', 'bow'], 'sword']);
  p.weapon = 'dagger';
  p.addWeapon('sword');
  assert.equal(p.weapon, 'dagger');
  assert.throws(() => p.addWeapon('spoon'), /unknown weapon/);
});

test('switchWeapon cycles through owned weapons, but not with one weapon or mid-attack', () => {
  const p = armed(['dagger', 'sword', 'bow'], 'dagger');
  p.update(STEP, press('switchWeapon'), FIELD);
  assert.equal(p.weapon, 'sword');
  p.update(STEP, press('switchWeapon'), FIELD);
  assert.equal(p.weapon, 'bow');
  p.update(STEP, press('switchWeapon'), FIELD);
  assert.equal(p.weapon, 'dagger');
  p.update(STEP, press('attack'), FIELD);
  p.update(STEP, press('switchWeapon'), FIELD);
  assert.equal(p.weapon, 'dagger', 'no switching mid-attack');
  const solo = newPlayer();
  solo.switchWeapon();
  assert.equal(solo.weapon, 'dagger');
});

test('the bow makes no hitbox and fires exactly one shot per attack', () => {
  const p = armed(['dagger', 'bow'], 'bow');
  p.update(STEP, press('attack'), FIELD);
  assert.equal(p.attacking, true);
  assert.equal(p.attackBox(), null);
  const c = p.center();
  assert.deepEqual(p.takeShot(), { facing: 'down', x: c.x, y: c.y });
  assert.equal(p.takeShot(), null);
});

test('getting hurt cancels an attack and any shot not yet taken', () => {
  const p = armed(['dagger', 'bow'], 'bow');
  p.update(STEP, press('attack'), FIELD);
  p.hurt(1, p.x - 10, p.y);
  assert.equal(p.attacking, false);
  assert.equal(p.takeShot(), null);
});
```

In `tests/room.test.js`: rename `the sword defeats a wolf and onEnemiesCleared fires once` to `a melee hit defeats a wolf and onEnemiesCleared fires once` (body unchanged — the dagger does 1 damage to a 1-health wolf) and add:

```js
test('the sword does more damage than the dagger', () => {
  const room = roomWithWolfNextToPlayer(NO_DROP);
  room.enemies[0].health = 2;
  room.player.addWeapon('sword');
  room.update(STEP, press('attack'));
  assert.equal(room.enemies.length, 0, 'one sword hit defeats a 2-health wolf');
});
```

In `tests/roomview.test.js` add (import `heldWeaponSprite` and `Player`):

```js
test('the held weapon is drawn on the melee hitbox, or as a bow in front of Lucy', () => {
  const p = Player.atTile(4, 4, 'right', { weapons: ['dagger', 'bow'], weapon: 'dagger' });
  assert.equal(heldWeaponSprite(p), null, 'nothing while not attacking');
  p.attackTimer = 0.1;
  const box = p.attackBox();
  assert.deepEqual(heldWeaponSprite(p), { name: 'dagger_right', x: box.x, y: box.y });
  p.weapon = 'bow';
  assert.equal(heldWeaponSprite(p).name, 'bow_right');
});
```

In `tests/input.test.js` add:

```js
test('Q switches weapons', () => {
  const input = new Input();
  input.keyDown('KeyQ');
  assert.ok(input.wasPressed('switchWeapon'));
});
```

Run; confirm failures.

- [ ] **Step 2: Config.** In `src/config.js` delete `swordTime`, `swordCooldown`, `swordReach`, `swordWidth` from `PLAYER`, change the `WOLF.hurtTime` comment to `// must be longer than every melee attackTime so one swing = one hit`, and add:

```js
// Weapons, in the order Lucy cycles through them.
export const WEAPON_ORDER = ['dagger', 'sword', 'bow'];
export const STARTING_WEAPON = 'dagger';
export const WEAPONS = {
  dagger: { kind: 'melee', damage: 1, attackTime: 0.18, cooldown: 0.1, reach: 9, width: 6 },
  sword: { kind: 'melee', damage: 2, attackTime: 0.25, cooldown: 0.15, reach: 12, width: 8 },
  bow: {
    kind: 'ranged', damage: 1, attackTime: 0.2, cooldown: 0.45,
    arrowSpeed: 160, arrowLength: 8, arrowThickness: 3,
    arrowStart: 8, // px from Lucy's centre to where the arrow appears
  },
};
```

- [ ] **Step 3: `src/game/loadout.js`:**

```js
import { WEAPON_ORDER, STARTING_WEAPON } from '../config.js';

/** The weapons Lucy carries and the one in her hand. */
export function defaultLoadout() {
  return { weapons: [STARTING_WEAPON], weapon: STARTING_WEAPON };
}

/** A loadout from untrusted data (a save, a caller): known weapons only, in order, always the dagger. */
export function cleanLoadout(data) {
  const listed = Array.isArray(data?.weapons) ? data.weapons : [];
  const owned = new Set([STARTING_WEAPON, ...listed]);
  const weapons = WEAPON_ORDER.filter((w) => owned.has(w));
  return { weapons, weapon: weapons.includes(data?.weapon) ? data.weapon : STARTING_WEAPON };
}
```

Add `'game/loadout.js',` to `MODULES` in `index.html`.

- [ ] **Step 4: Player.** In `src/game/player.js`: import `WEAPONS, WEAPON_ORDER` from config and `cleanLoadout` from `./loadout.js`. Constructor signature `constructor(x, y, facing = 'down', loadout = undefined)`; replace `this.swordTimer = 0;` with:

```js
    const kit = cleanLoadout(loadout);
    this.weapons = kit.weapons;
    this.weapon = kit.weapon;
    this.attackTimer = 0;
    this.pendingShot = false;
```

`atTile(col, row, facing = 'down', loadout = undefined)` passes `loadout` to the constructor. Replace `attacking`, the attack part of `update`, and `swordBox` with:

```js
  get attacking() {
    return this.attackTimer > 0;
  }
```

```js
    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackTimer = 0;
        this.cooldown = WEAPONS[this.weapon].cooldown;
      }
      return;
    }
    if (input.wasPressed('switchWeapon')) this.switchWeapon();
    if (input.wasPressed('attack') && this.cooldown === 0) {
      const w = WEAPONS[this.weapon];
      this.attackTimer = w.attackTime;
      this.pendingShot = w.kind === 'ranged';
      return;
    }
```

```js
  /** The melee hitbox while attacking; null for the bow or when not attacking. */
  attackBox() {
    if (!this.attacking) return null;
    const w = WEAPONS[this.weapon];
    if (w.kind !== 'melee') return null;
    const { reach, width } = w;
    const { x: cx, y: cy } = this.center();
    switch (this.facing) {
      case 'up':
        return { x: cx - width / 2, y: this.y - reach, w: width, h: reach };
      case 'down':
        return { x: cx - width / 2, y: this.y + this.h, w: width, h: reach };
      case 'left':
        return { x: this.x - reach, y: cy - width / 2, w: reach, h: width };
      default:
        return { x: this.x + this.w, y: cy - width / 2, w: reach, h: width };
    }
  }

  /** A bow shot to spawn, once per bow attack: {facing, x, y} from Lucy's centre. */
  takeShot() {
    if (!this.pendingShot) return null;
    this.pendingShot = false;
    return { facing: this.facing, ...this.center() };
  }

  addWeapon(kind) {
    if (!WEAPONS[kind]) throw new Error(`unknown weapon "${kind}"`);
    if (this.weapons.includes(kind)) return;
    this.weapons = WEAPON_ORDER.filter((w) => w === kind || this.weapons.includes(w));
    this.weapon = kind;
  }

  switchWeapon() {
    if (this.attacking || this.weapons.length < 2) return;
    const i = this.weapons.indexOf(this.weapon);
    this.weapon = this.weapons[(i + 1) % this.weapons.length];
  }
```

In `hurt`, replace `this.swordTimer = 0;` with `this.attackTimer = 0;` and `this.pendingShot = false;`.

- [ ] **Step 5: Room melee damage.** In `src/game/room.js` import `WEAPONS` and replace the sword block with:

```js
    const hit = p.attackBox();
    if (hit) {
      const { x, y } = p.center();
      const damage = WEAPONS[p.weapon].damage;
      for (const e of this.enemies) {
        if (!e.dead && overlaps(hit, e) && e.hurt(damage, x, y) && e.dead) this.dropLoot(e);
      }
    }
```

- [ ] **Step 6: Input.** In `src/engine/input.js` `KEY_ACTIONS` add `KeyQ: 'switchWeapon',` (after `KeyN`).

- [ ] **Step 7: Drawing.** In `src/game/roomview.js` replace `drawPlayer` with:

```js
function drawPlayer(r, p) {
  if (p.invuln > 0 && Math.floor(p.invuln * 10) % 2 === 1) return; // flicker while invulnerable
  const held = heldWeaponSprite(p);
  if (held && p.facing === 'up') r.sprite(held.name, held.x, held.y); // behind Lucy
  r.sprite(p.spriteName(), p.x - PLAYER.spriteOffset.x, p.y - PLAYER.spriteOffset.y);
  if (held && p.facing !== 'up') r.sprite(held.name, held.x, held.y);
}

/** What Lucy holds out while attacking: the blade on its hitbox, or the bow just in front of her. */
export function heldWeaponSprite(p) {
  if (!p.attacking) return null;
  const box = p.attackBox();
  if (box) return { name: `${p.weapon}_${p.facing}`, x: box.x, y: box.y };
  const { x: cx, y: cy } = p.center();
  switch (p.facing) {
    case 'up':
      return { name: 'bow_up', x: cx - 6, y: p.y - 4 };
    case 'down':
      return { name: 'bow_down', x: cx - 6, y: p.y + p.h - 2 };
    case 'left':
      return { name: 'bow_left', x: p.x - 4, y: cy - 6 };
    default:
      return { name: 'bow_right', x: p.x + p.w - 2, y: cy - 6 };
  }
}
```

(The sword's sprites are 8×12 / 12×8 = its reach × width; the dagger's are 6×9 / 9×6; the bow's are 6×12 / 12×6.)

- [ ] **Step 8: Run the full suite; all pass.** `grep -rn "sword[A-Z]\|swordBox\|swordTimer" src tests` returns nothing.

- [ ] **Step 9: Commit** — `git commit -m "feat: dagger, sword and bow on the player; Q switches weapons"`.

### Task 6: Arrows

**Files:**
- Create: `src/game/projectiles.js`, `tests/projectiles.test.js`
- Modify: `src/game/room.js`, `src/game/roomview.js`, `index.html` (`MODULES`), `tests/room.test.js`, `tests/roomview.test.js`

**Interfaces:**
- Consumes: `Player#takeShot()`, `WEAPONS.bow`, `DIRS`.
- Produces: `class Arrow { constructor(facing, cx, cy); x, y, w, h, damage, done; update(dt, isSolidAt); center(); spriteName() }`; `Room#arrows`; `Room#hitEnemy(enemy, damage, fromX, fromY)` (used by melee and arrows; later tasks extend it).

- [ ] **Step 1: Failing tests** — `tests/projectiles.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Arrow } from '../src/game/projectiles.js';
import { WEAPONS, STEP, TILE } from '../src/config.js';
import { gridSolid, run } from './helpers.js';

const FIELD = gridSolid([
  '##########',
  '#........#',
  '#........#',
  '#........#',
  '##########',
]);
const bow = WEAPONS.bow;

test('an arrow is centred on its start point, long side along its flight', () => {
  const a = new Arrow('right', 50, 40);
  assert.deepEqual([a.w, a.h], [bow.arrowLength, bow.arrowThickness]);
  assert.deepEqual(a.center(), { x: 50, y: 40 });
  const up = new Arrow('up', 50, 40);
  assert.deepEqual([up.w, up.h], [bow.arrowThickness, bow.arrowLength]);
  assert.equal(up.spriteName(), 'arrow_up');
  assert.equal(a.damage, bow.damage);
});

test('an arrow flies at arrowSpeed in its direction', () => {
  const a = new Arrow('right', 40, 40);
  run(15, () => a.update(STEP, FIELD));
  assert.ok(Math.abs(a.center().x - (40 + bow.arrowSpeed * 0.25)) < 0.01);
  assert.equal(a.center().y, 40);
  assert.equal(a.done, false);
});

test('an arrow stops when it reaches a wall', () => {
  const a = new Arrow('left', 3 * TILE, 2 * TILE);
  run(60, () => a.update(STEP, FIELD));
  assert.equal(a.done, true);
  assert.ok(a.x > 0, 'it stopped at the wall, not past it');
});

test('a finished arrow no longer moves', () => {
  const a = new Arrow('up', 40, 40);
  a.done = true;
  a.update(STEP, FIELD);
  assert.deepEqual(a.center(), { x: 40, y: 40 });
});
```

In `tests/room.test.js` add:

```js
function roomWithBowAndWolf(wolfX) {
  const room = new Room(testRoomDef({ entities: [{ type: 'wolf', x: wolfX, y: 5 }] }), { rng: NO_DROP });
  const p = room.player;
  p.x = 3 * TILE + 2;
  p.y = 5 * TILE + 2;
  p.facing = 'right';
  p.addWeapon('bow');
  const wolf = room.enemies[0];
  wolf.update = () => {}; // hold the wolf still for the test
  return { room, p, wolf };
}

test('a bow shot flies across the room and hits a wolf once', () => {
  const { room, wolf } = roomWithBowAndWolf(10);
  room.update(STEP, press('attack'));
  assert.equal(room.arrows.length, 1);
  run(60, () => room.update(STEP, NONE));
  assert.equal(wolf.health, 1);
  assert.equal(room.arrows.length, 0);
});

test('an arrow that misses stops at the wall', () => {
  const { room, p, wolf } = roomWithBowAndWolf(10);
  p.facing = 'left';
  room.update(STEP, press('attack'));
  run(60, () => room.update(STEP, NONE));
  assert.equal(room.arrows.length, 0);
  assert.equal(wolf.health, 2);
});
```

In `tests/roomview.test.js` add (import `fakeInput` from `./helpers.js`):

```js
test('arrows in flight are drawn', () => {
  const room = new Room(testRoomDef());
  room.player.addWeapon('bow');
  room.update(1 / 60, fakeInput({ pressed: ['attack'] }));
  const r = fakeRenderer();
  drawRoom(r, room);
  assert.equal(r.calls.filter((c) => c.name === 'arrow_down').length, 1);
});
```

Run; confirm failures.

- [ ] **Step 2: `src/game/projectiles.js`:**

```js
import { WEAPONS } from '../config.js';
import { boxHitsSolid } from '../engine/collision.js';
import { DIRS } from './direction.js';

/** An arrow from Lucy's bow: flies straight until it hits a wall, the map edge or an enemy. */
export class Arrow {
  constructor(facing, cx, cy) {
    const bow = WEAPONS.bow;
    const across = facing === 'left' || facing === 'right';
    this.facing = facing;
    this.w = across ? bow.arrowLength : bow.arrowThickness;
    this.h = across ? bow.arrowThickness : bow.arrowLength;
    this.x = cx - this.w / 2;
    this.y = cy - this.h / 2;
    this.vx = DIRS[facing].x * bow.arrowSpeed;
    this.vy = DIRS[facing].y * bow.arrowSpeed;
    this.damage = bow.damage;
    this.done = false;
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  /** Moves less than a tile per step at any sane speed, so it can't skip through a wall. */
  update(dt, isSolidAt) {
    if (this.done) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (boxHitsSolid(this, isSolidAt)) this.done = true; // walls, NPC tiles and outside the map
  }

  spriteName() {
    return `arrow_${this.facing}`;
  }
}
```

Add `'game/projectiles.js',` to `MODULES`.

- [ ] **Step 3: Room.** In `src/game/room.js` import `Arrow` and `DIRS` (`./direction.js`) and `WEAPONS` (already); in the constructor add `this.arrows = [];` next to `this.pickups`. In `update`, right after the enemy update loop, replace the melee block from Task 5 with:

```js
    const shot = p.takeShot();
    if (shot) {
      const d = DIRS[shot.facing];
      const start = WEAPONS.bow.arrowStart;
      this.arrows.push(new Arrow(shot.facing, shot.x + d.x * start, shot.y + d.y * start));
    }
    for (const a of this.arrows) {
      a.update(dt, this.isSolidAt);
      if (a.done) continue;
      const target = this.enemies.find((e) => !e.dead && overlaps(a, e));
      if (target) {
        a.done = true; // one arrow, one hit (even if the enemy is still flashing)
        const c = a.center();
        this.hitEnemy(target, a.damage, c.x, c.y);
      }
    }
    this.arrows = this.arrows.filter((a) => !a.done);

    const hit = p.attackBox();
    if (hit) {
      const { x, y } = p.center();
      const damage = WEAPONS[p.weapon].damage;
      for (const e of this.enemies) {
        if (!e.dead && overlaps(hit, e)) this.hitEnemy(e, damage, x, y);
      }
    }
```

and add the method (next to `dropLoot`):

```js
  /** Damage an enemy; returns true if the hit landed. Handles what a defeat leaves behind. */
  hitEnemy(enemy, damage, fromX, fromY) {
    const landed = enemy.hurt(damage, fromX, fromY);
    if (landed && enemy.dead) this.dropLoot(enemy);
    return landed;
  }
```

- [ ] **Step 4: Drawing.** In `drawRoom`'s `drawables` add, after the enemies line:

```js
      ...room.arrows.filter(inView).map((a) => ({ bottom: a.y + a.h, draw: () => r.sprite(a.spriteName(), a.x, a.y) })),
```

- [ ] **Step 5: Run the full suite; all pass.**

- [ ] **Step 6: Commit** — `git commit -m "feat: the bow fires arrows that fly until they hit something"`.

### Task 7: Weapon pickups, gifts and the HUD weapon icon

**Files:**
- Modify: `src/game/items.js`, `src/game/roomdef.js`, `src/game/room.js`, `src/game/hud.js`, `tests/items.test.js`, `tests/room.test.js`, `tests/roomdef.test.js`, `tests/hud.test.js`

**Interfaces:**
- Produces: entity types `sword`, `bow` (pickups); `Room#giveWeapon(kind)`; HUD draws `icon_<weapon>` right of the hearts.

- [ ] **Step 1: Failing tests.**

`tests/items.test.js` (import `Player` from `../src/game/player.js` if not already):

```js
test('a weapon pickup gives and equips that weapon, shown by its icon', () => {
  const p = Player.atTile(1, 1);
  const bow = Pickup.atTile('bow', 1, 1);
  assert.equal(bow.spriteName(), 'icon_bow');
  bow.applyTo(p);
  assert.deepEqual([p.weapons, p.weapon, bow.taken], [['dagger', 'bow'], 'bow', true]);
  assert.equal(Pickup.atTile('sword', 1, 1).spriteName(), 'icon_sword');
});
```

`tests/roomdef.test.js`:

```js
test('sword and bow pickups are valid entities', () => {
  assert.deepEqual(validateRoomDef(testRoomDef({ entities: [{ type: 'sword', x: 3, y: 3 }, { type: 'bow', x: 4, y: 3 }] })), []);
});
```

`tests/room.test.js`:

```js
test('walking onto a weapon pickup equips it', () => {
  const room = new Room(testRoomDef({ entities: [{ type: 'sword', x: 7, y: 2 }] }));
  run(20, () => room.update(STEP, hold('down')));
  assert.equal(room.player.weapon, 'sword');
  assert.equal(room.pickups.length, 0);
});

test('giveWeapon hands Lucy a weapon from a hook', () => {
  const room = new Room(testRoomDef({ hooks: { onEnter: (r) => r.giveWeapon('bow') } }));
  assert.deepEqual(room.player.weapons, ['dagger', 'bow']);
});
```

`tests/hud.test.js` (import `drawHud` and `Room`, `testRoomDef`):

```js
test('the HUD shows the weapon in hand', () => {
  const room = new Room(testRoomDef());
  const sprites = [];
  const r = { rect() {}, text() {}, sprite: (name, x, y) => sprites.push({ name, x, y }) };
  drawHud(r, room);
  const icon = sprites.find((s) => s.name.startsWith('icon_'));
  assert.equal(icon.name, 'icon_dagger');
  const lastHeart = Math.max(...sprites.filter((s) => s.name.startsWith('heart_')).map((s) => s.x));
  assert.ok(icon.x > lastHeart + 8, 'to the right of the hearts');
});
```

Run; confirm failures.

- [ ] **Step 2: Implement.**

`src/game/items.js`: import `WEAPONS`; update the class comment to `'key', 'heart', or a weapon ('sword', 'bow')`; replace `applyTo` and `spriteName`:

```js
  applyTo(player) {
    if (this.kind === 'key') player.hasKey = true;
    else if (this.kind === 'heart') player.heal(HEART_HEAL);
    else if (WEAPONS[this.kind]) player.addWeapon(this.kind);
    this.taken = true;
  }

  spriteName() {
    if (this.kind === 'key') return 'key';
    if (this.kind === 'heart') return 'heart_full';
    return `icon_${this.kind}`;
  }
```

`src/game/roomdef.js`: `export const ENTITY_TYPES = ['npc', 'wolf', 'key', 'heart', 'sword', 'bow'];`

`src/game/room.js` `spawn`: extend the pickup case to `case 'key': case 'heart': case 'sword': case 'bow':`; add to the hook API:

```js
  giveWeapon(kind) {
    this.player.addWeapon(kind);
  }
```

`src/game/hud.js` `drawHud`, after the hearts line:

```js
  const hearts = p.maxHealth / 2;
  r.sprite(`icon_${p.weapon}`, 4 + hearts * 10 + 4, 4);
```

- [ ] **Step 3: Run the full suite; all pass.**

- [ ] **Step 4: Commit** — `git commit -m "feat: sword and bow pickups, giveWeapon, weapon icon in the HUD"`.

### Task 8: Carry weapons between rooms and in the save

**Files:**
- Modify: `src/engine/save.js`, `src/game/player.js`, `src/game/room.js`, `src/game/scenes/play.js`, `src/game/scenes/title.js`, `src/game/scenes/victory.js`, `src/main.js`, `tests/save.test.js`, `tests/scenes-game.test.js`, `tests/player.test.js`

**Interfaces:**
- Consumes: `defaultLoadout`, `cleanLoadout` (Task 5).
- Produces: `Player#loadout` (copy); `new Room(def, { rng, attempt, loadout })`; `game.loadout`, `game.canSwitchWeapon` on the game context; save data `{ roomIndex, weapons, weapon }`.

- [ ] **Step 1: Failing tests.**

`tests/save.test.js`:

```js
test('extra fields such as the loadout are kept', () => {
  const save = createSave(memoryStorage());
  save.save({ roomIndex: 1, weapons: ['dagger', 'bow'], weapon: 'bow' });
  assert.deepEqual(save.load(), { roomIndex: 1, weapons: ['dagger', 'bow'], weapon: 'bow' });
});
```

(`memoryStorage()` is the helper already defined at the top of `tests/save.test.js`.)

`tests/player.test.js`:

```js
test('loadout is a copy of what Lucy carries', () => {
  const p = armed(['dagger', 'sword'], 'sword');
  const l = p.loadout;
  assert.deepEqual(l, { weapons: ['dagger', 'sword'], weapon: 'sword' });
  l.weapons.push('bow');
  assert.deepEqual(p.weapons, ['dagger', 'sword']);
});
```

`tests/scenes-game.test.js`: change `entering a room saves progress` to expect `{ roomIndex: 1, weapons: ['dagger'], weapon: 'dagger' }`, and add:

```js
test('a room starts with the weapons Lucy carried in', () => {
  const game = fakeGame();
  game.loadout = { weapons: ['dagger', 'sword'], weapon: 'sword' };
  const play = new PlayScene(game, 0);
  assert.equal(play.room.player.weapon, 'sword');
  assert.deepEqual(game.stored, { roomIndex: 0, weapons: ['dagger', 'sword'], weapon: 'sword' });
});

test('weapons found in a room are carried to the next one', () => {
  const game = fakeGame();
  const play = new PlayScene(game, 0);
  play.room.player.addWeapon('bow');
  play.room.completed = true;
  play.update(STEP, NONE);
  assert.deepEqual(game.loadout, { weapons: ['dagger', 'bow'], weapon: 'bow' });
  assert.deepEqual(game.calls, [['start', 1]]);
});

test('after a defeat the room restarts with the weapons Lucy entered with', () => {
  const game = fakeGame();
  const play = new PlayScene(game, 0);
  play.room.player.addWeapon('bow');
  play.room.player.hurt(99, 0, 0);
  play.update(STEP, NONE);
  run(Math.ceil(DEATH_PAUSE / STEP) + 1, () => play.update(STEP, NONE));
  assert.deepEqual(play.room.player.weapons, ['dagger']);
});

test('the swap control is offered only with two or more weapons', () => {
  const game = fakeGame();
  const play = new PlayScene(game, 0);
  play.update(STEP, NONE);
  assert.equal(game.canSwitchWeapon, false);
  play.room.player.addWeapon('sword');
  play.update(STEP, NONE);
  assert.equal(game.canSwitchWeapon, true);
  new TitleScene(game);
  assert.equal(game.canSwitchWeapon, false);
});

test('title: continuing restores the saved weapons; a new game resets them', () => {
  const game = fakeGame({ saved: { roomIndex: 1, weapons: ['dagger', 'bow'], weapon: 'bow' } });
  new TitleScene(game).update(STEP, press('attack'));
  assert.deepEqual(game.loadout, { weapons: ['dagger', 'bow'], weapon: 'bow' });
  game.stored = { roomIndex: 1, weapons: ['dagger', 'bow'], weapon: 'bow' };
  new TitleScene(game).update(STEP, press('newGame'));
  assert.deepEqual(game.loadout, { weapons: ['dagger'], weapon: 'dagger' });
});

test('playing again after winning starts with just the dagger', () => {
  const game = fakeGame();
  game.loadout = { weapons: ['dagger', 'sword'], weapon: 'sword' };
  const v = new VictoryScene(game);
  run(60, () => v.update(STEP, NONE));
  v.update(STEP, press('attack'));
  assert.deepEqual(game.loadout, { weapons: ['dagger'], weapon: 'dagger' });
});
```

Run; confirm failures.

- [ ] **Step 2: Implement.**

`src/engine/save.js` `load()`: return every field when the room index is valid:

```js
        return Number.isInteger(data?.roomIndex) && data.roomIndex >= 0 ? { ...data } : null;
```

and update the doc comment to "Remembers which room the player reached (plus whatever else the game stores with it)."

`src/game/player.js`:

```js
  /** A copy of the weapons Lucy carries and the one in her hand. */
  get loadout() {
    return { weapons: [...this.weapons], weapon: this.weapon };
  }
```

`src/game/room.js` constructor: `constructor(def, { rng = Math.random, attempt = 1, loadout } = {})` and `this.player = Player.atTile(grid.spawn.col, grid.spawn.row, grid.spawn.facing, loadout);`

`src/game/scenes/play.js`: import `cleanLoadout` from `../loadout.js`; constructor:

```js
  constructor(game, index) {
    this.game = game;
    this.index = index;
    this.attempt = 1;
    this.deathTimer = 0;
    this.entryLoadout = cleanLoadout(game.loadout); // what Lucy brought in; a retry starts from this
    this.room = this.buildRoom();
    game.save.save({ roomIndex: index, ...this.entryLoadout });
  }

  buildRoom() {
    return new Room(this.game.rooms[this.index], {
      rng: this.game.rng,
      attempt: this.attempt,
      loadout: this.entryLoadout,
    });
  }
```

In `update`, right after `this.room.update(dt, input);` add `this.game.canSwitchWeapon = this.room.player.weapons.length > 1;`, and in the completed branch copy the loadout back before moving on:

```js
    if (this.room.completed) {
      this.game.loadout = this.room.player.loadout;
      const next = this.index + 1;
      if (next < this.game.rooms.length) this.game.start(next);
      else this.game.win();
    }
```

`src/game/scenes/title.js`: import `defaultLoadout, cleanLoadout` from `../loadout.js`. Constructor: keep `const saved = game.save.load();`, store `this.saved = saved;`, and set `game.canSwitchWeapon = false;`. In `update`: in the new-game branch set `this.game.loadout = defaultLoadout();` before `this.game.start(0)`; in the continue branch set `this.game.loadout = this.resumeIndex > 0 ? cleanLoadout(this.saved) : defaultLoadout();` before `this.game.start(this.resumeIndex)`.

`src/game/scenes/victory.js`: import `defaultLoadout`; constructor sets `game.canSwitchWeapon = false;`; before `this.game.start(0)` set `this.game.loadout = defaultLoadout();`.

`src/main.js`: import `defaultLoadout` from `./game/loadout.js`; add to the `game` object: `loadout: defaultLoadout(),` and `canSwitchWeapon: false, // PlayScene sets this; the touch Swap button follows it`.

- [ ] **Step 3: Run the full suite; all pass.**

- [ ] **Step 4: Commit** — `git commit -m "feat: weapons carry between rooms and are saved"`.

### Task 9: Touch Attack and Swap buttons; control hints

**Files:**
- Modify: `index.html`, `src/engine/touch.js`, `src/engine/input.js`, `src/main.js`, `src/game/scenes/title.js`, `src/game/scenes/victory.js`, `tests/touch.test.js`, `tests/scenes-game.test.js`

**Interfaces:**
- Consumes: `game.canSwitchWeapon` (Task 8).
- Produces: `TOUCH_CODES = { up, down, left, right, attack: 'TouchAttack', talk: 'TouchTalk', swap: 'TouchSwap' }`; `attachTouch(input, { dpad, attack, talk, swap, root, onFirstTouch }) → { setSwapVisible(visible) }`; markup `#btn-attack`, `#btn-swap`; `body.can-swap` shows Swap.

- [ ] **Step 1: Failing tests.**

`tests/touch.test.js`: in `touch codes drive the same actions as the keyboard` use `TOUCH_CODES.attack` instead of `TOUCH_CODES.sword`, and add:

```js
test('the Swap button switches weapons', () => {
  const input = new Input();
  input.keyDown(TOUCH_CODES.swap);
  assert.ok(input.wasPressed('switchWeapon'));
});
```

`tests/scenes-game.test.js`: update the hint tests' expected strings —
keyboard: `'Arrows/WASD move · Space attack · Q switch · E talk'`;
touch: `'Tap Attack to continue (room 2)'`, `'Tap Talk for a new game'` (unchanged), `'D-pad move · Attack · Swap · Talk'`, `'Tap Attack to start'`; victory: `'Tap Attack to play again'`. Run; confirm failures.

- [ ] **Step 2: Input codes.** In `src/engine/input.js` replace `TouchSword: 'attack',` with `TouchAttack: 'attack',` and add `TouchSwap: 'switchWeapon',`.

- [ ] **Step 3: `src/engine/touch.js`.** `TOUCH_CODES`: replace `sword: 'TouchSword'` with `attack: 'TouchAttack'` and add `swap: 'TouchSwap'`. Change `attachTouch`:

```js
export function attachTouch(input, { dpad, attack, talk, swap, root = document.body, onFirstTouch }) {
  const controls = {
    /** Show the Swap button only when Lucy has more than one weapon. */
    setSwapVisible(visible) {
      root.classList.toggle('can-swap', Boolean(visible));
    },
  };
  if (!dpad || !attack || !talk || !swap) return controls;
```

Replace `button(sword, TOUCH_CODES.sword);` with `button(attack, TOUCH_CODES.attack);` and add `button(swap, TOUCH_CODES.swap);`; change the contextmenu loop to `[dpad, attack, talk, swap]`; end the function with `return controls;`.

- [ ] **Step 4: Markup and CSS in `index.html`.** Replace the `#btns` block with:

```html
<div id="btns" class="ctl" aria-hidden="true">
  <div id="btn-talk" class="btn">TALK</div>
  <div id="btn-swap" class="btn">SWAP</div>
  <div id="btn-attack" class="btn">ATTACK</div>
</div>
```

In the CSS replace the `#btns` rule and the `#btn-sword` rule with:

```css
  /* Buttons: Talk top-left, Swap top-right (small), Attack bottom-right (biggest, under the thumb). */
  body.touch #btns { display: grid; grid-template-areas: "talk swap" ". attack";
    gap: calc(var(--ctl) * 0.06); align-content: center; justify-content: center; align-items: center; justify-items: center; }
  #btn-talk { grid-area: talk; background: rgba(63, 111, 181, 0.6); }
  #btn-attack { grid-area: attack; background: rgba(214, 50, 74, 0.55); }
  #btn-swap { grid-area: swap; width: calc(var(--ctl) * 0.32); height: calc(var(--ctl) * 0.32);
    background: rgba(224, 166, 60, 0.6); font-size: calc(var(--ctl) * 0.07); visibility: hidden; }
  body.can-swap #btn-swap { visibility: visible; }
```

(and delete the old `#btn-talk` background rule). Keep `.btn` sizes (0.46 × `--ctl`); set `#btn-talk` to `width/height: calc(var(--ctl) * 0.42)`.

- [ ] **Step 5: `src/main.js`.** Pass `attack: document.getElementById('btn-attack')`, `swap: document.getElementById('btn-swap')` (drop `sword`), keep the result: `const touchControls = attachTouch(input, { … });` In `frame`, after the update `while` loop, add `touchControls.setSwapVisible(game.canSwitchWeapon);`.

- [ ] **Step 6: Hints.** `src/game/scenes/title.js`: `const go = this.game.touch ? 'Tap Attack' : 'Press Space';` and hints `this.game.touch ? 'D-pad move · Attack · Swap · Talk' : 'Arrows/WASD move · Space attack · Q switch · E talk'`. `victory.js`: `'Tap Attack to play again'`.

- [ ] **Step 7: Run the full suite; all pass.** Then a quick browser check (phone landscape and portrait with touch emulation): the three buttons don't overlap or clip; Swap is hidden at the start; screenshots read.

- [ ] **Step 8: Commit** — `git commit -m "feat: touch Attack and Swap buttons; weapon-aware hints"`.

### Task 10: Weapons in Room 1; Phase 2 wrap-up

**Files:**
- Modify: `src/rooms/room1-lantern-waste.js`, `tests/rooms.test.js`, `PLAYTEST.md`, `README.md`, `CLAUDE.md`, engine spec, `index.html` (`VERSION`)

- [ ] **Step 1: Failing test** — `tests/rooms.test.js`:

```js
test('Lantern Waste hides a sword on the path and a bow in a corner', () => {
  const room = new Room(lanternWaste, { rng: () => 0.99 });
  const at = (kind) => room.pickups.filter((i) => i.kind === kind).map((i) => [Math.floor(i.x / TILE), Math.floor(i.y / TILE)]);
  assert.deepEqual(at('sword'), [[15, 10]]);
  assert.deepEqual(at('bow'), [[29, 2]]);
  const p = room.player;
  p.x = 15 * TILE + 2;
  p.y = 10 * TILE + 2;
  room.update(STEP, NONE);
  assert.equal(p.weapon, 'sword');
});
```

- [ ] **Step 2: Add the pickups** to Room 1's `entities`: `{ type: 'sword', x: 15, y: 10 }`, `{ type: 'bow', x: 29, y: 2 }`. Update Tumnus's second line to `"Careful! The White Witch's wolves are prowling these woods. They say a sword lies along the path."`.

- [ ] **Step 3: Run the full suite; all pass.**

- [ ] **Step 4: Docs.**
  - Engine spec: Controls table — Attack (Space / Attack button), Switch weapon (Q / Swap button); a **Weapons** section summarising the dagger/sword/bow table, unlimited arrows, pickups, `giveWeapon`, loadout carried between rooms and restored on a retry, save format `{ roomIndex, weapons, weapon }`; entity types add `sword`, `bow`; room API adds `giveWeapon(kind)`; architecture tree adds `loadout.js`, `projectiles.js`.
  - `CLAUDE.md` hard constraints: "Arrows/WASD to move, Space to attack, Q to switch weapons, E/Enter to interact; on touch screens a D-pad with Attack, Talk and Swap buttons".
  - `README.md` controls table: Attack row (Space / Attack button), Switch weapon row (Q / Swap button, appears once Lucy has two weapons).
  - `PLAYTEST.md`: a **Weapons** section — Lucy starts with the dagger (short, quick); the sword on the path equips on touch and reaches further, one hit per wolf; the bow in the top-right nook fires arrows that stop at trees/rocks and hit once; Q (or Swap) cycles weapons and the HUD icon follows; losing all hearts after picking something up puts it back; refreshing and continuing keeps the weapons found in earlier rooms (needs 2+ rooms; note as not testable yet). Touch section: Attack replaces Sword; Swap appears after the second weapon.
- [ ] **Step 5: Bump** `VERSION` to `'2026-11-23c'`.

- [ ] **Step 6: Browser check** (keyboard 1280×800, then touch phone landscape): pick up the sword (HUD icon changes), switch with Q/Swap, fetch the bow from the nook, shoot a wolf from range, hit a tree; dagger, sword and bow sprites look right in all four directions. Read every screenshot. Console clean.

- [ ] **Step 7: Commit** — `git commit -m "feat: Lantern Waste gets a sword and a hidden bow"`.

---

# Phase 3 — Bosses

### Task 11: Enemy registry and generic enemy drawing

**Files:**
- Modify: `src/game/enemies.js`, `src/game/roomdef.js`, `src/game/room.js`, `src/game/roomview.js`, `tests/enemies.test.js`, `tests/room.test.js`, `tests/roomdef.test.js`

**Interfaces:**
- Produces: `ENEMY_TYPES` in `enemies.js`, shaped as `{ [type]: { create(col, row, rng), footprint: {cols, rows}, heartDropChance, boss } }` (only `wolf` for now). It also produces the **enemy contract** every enemy class follows:
  - `kind` (registry key);
  - `x, y, w, h`, `center()`, `damage`;
  - `dead`: remove from the room;
  - `defeated`: beaten; can't be hit, does no damage, doesn't count as remaining;
  - `boss` (bool);
  - `update(dt, player, isSolidAt)`;
  - `hurt(amount, fromX, fromY) → bool` (did it land);
  - `sprites() → [{ name, x, y, alpha }]` (world pixels, drawn in order).
- Also produced:
  - `ENTITY_TYPES` is built from the item list plus the registry keys.
  - `Room#dropItem(kind, x, y)` puts a pickup centred on a world-pixel point.
  - `Room#enemiesRemaining()` counts enemies that aren't `defeated`.

- [ ] **Step 1: Failing tests.**

`tests/enemies.test.js` (import `ENEMY_TYPES`):

```js
test('the registry builds wolves on their tile', () => {
  const w = ENEMY_TYPES.wolf.create(3, 4, seqRng([0]));
  assert.ok(w instanceof Wolf);
  assert.deepEqual([w.kind, w.boss, w.x, w.y], ['wolf', false, 3 * TILE + 2, 4 * TILE + 2]);
  assert.deepEqual(ENEMY_TYPES.wolf.footprint, { cols: 1, rows: 1 });
  assert.equal(ENEMY_TYPES.wolf.heartDropChance, WOLF.heartDropChance);
});

test('a wolf draws as one sprite, see-through while hurt', () => {
  const w = Wolf.atTile(3, 3, seqRng([0]));
  assert.deepEqual(w.sprites(), [{ name: 'wolf_down_0', x: w.x - WOLF.spriteOffset.x, y: w.y - WOLF.spriteOffset.y, alpha: 1 }]);
  w.hurt(1, 0, 0);
  assert.equal(w.sprites()[0].alpha, 0.5);
});

test('a wolf is defeated exactly when it is dead', () => {
  const w = Wolf.atTile(3, 3, seqRng([0]));
  assert.equal(w.defeated, false);
  w.hurt(99, 0, 0);
  assert.equal(w.defeated, true);
});
```

`tests/roomdef.test.js`:

```js
test('entity types include every registered enemy, NPCs and items', () => {
  for (const t of ['npc', 'key', 'heart', 'sword', 'bow', 'wolf']) assert.ok(ENTITY_TYPES.includes(t), t);
});
```

(import `ENTITY_TYPES` from `../src/game/roomdef.js`).

`tests/room.test.js`:

```js
test('dropItem places a pickup centred on a point', () => {
  const room = new Room(testRoomDef());
  room.dropItem('key', 100, 60);
  const k = room.pickups[0];
  assert.deepEqual([k.kind, k.x + k.w / 2, k.y + k.h / 2], ['key', 100, 60]);
});

// Already passes today; it guards the new registry lookup in spawn.
test('an unknown entity type passed to spawn throws', () => {
  const room = new Room(testRoomDef());
  assert.throws(() => room.spawn({ type: 'dragon', x: 3, y: 3 }), /unknown entity type "dragon"/);
});
```

Run; confirm failures.

- [ ] **Step 2: `src/game/enemies.js`.** Add `this.kind = 'wolf';` and `this.boss = false;` to the `Wolf` constructor; add:

```js
  get defeated() {
    return this.dead;
  }

  /** What to draw, in world pixels. */
  sprites() {
    return [{
      name: this.spriteName(),
      x: this.x - WOLF.spriteOffset.x,
      y: this.y - WOLF.spriteOffset.y,
      alpha: this.hurtTimer > 0 ? 0.5 : 1,
    }];
  }
```

and at the bottom of the file:

```js
/**
 * Every enemy a room can place, by entity type. Adding an enemy = its class + sprites + one line here.
 * footprint: tiles it covers from its (x, y) tile, rightwards and down; all must be open floor.
 */
export const ENEMY_TYPES = {
  wolf: { create: (col, row, rng) => Wolf.atTile(col, row, rng), footprint: { cols: 1, rows: 1 }, heartDropChance: WOLF.heartDropChance, boss: false },
};
```

- [ ] **Step 3: `src/game/roomdef.js`.** `import { ENEMY_TYPES } from './enemies.js';` and

```js
export const ENTITY_TYPES = ['npc', 'key', 'heart', 'sword', 'bow', ...Object.keys(ENEMY_TYPES)];
```

- [ ] **Step 4: `src/game/room.js`.** Replace the `Wolf` import with `import { ENEMY_TYPES } from './enemies.js';` and remove `WOLF` from the config import. In `spawn`, replace `case 'wolf':` with a registry lookup before the `switch`:

```js
  spawn(e) {
    const enemy = ENEMY_TYPES[e.type];
    if (enemy) {
      this.enemies.push(enemy.create(e.x, e.y, this.rng));
      this.hadEnemies = true;
      this.clearedFired = false;
      return;
    }
    switch (e.type) {
```

Change:
- `enemiesRemaining()` → `return this.enemies.filter((e) => !e.defeated).length;`
- In `update`, the arrow target search → `this.enemies.find((e) => !e.defeated && overlaps(a, e))`.
- The melee loop condition → `!e.defeated && overlaps(hit, e)`.
- The contact-damage condition → `!e.defeated && overlaps(e, p)`.
- The cleared check → `this.enemiesRemaining() === 0` (instead of `this.enemies.length === 0`).

`this.enemies = this.enemies.filter((e) => !e.dead);` stays. In `hitEnemy`, use `enemy.defeated` instead of `enemy.dead`. Replace `dropLoot` and add `dropItem`:

```js
  dropLoot(enemy) {
    if (this.rng() < ENEMY_TYPES[enemy.kind].heartDropChance) {
      const c = enemy.center();
      this.dropItem('heart', c.x, c.y);
    }
  }
```

```js
  /** Put a pickup centred on a point in world pixels (e.g. where an enemy stood). */
  dropItem(kind, x, y) {
    this.pickups.push(Pickup.centeredOn(kind, x, y));
  }
```

(`dropItem` goes in the hook API section.)

- [ ] **Step 5: `src/game/roomview.js`.**
  - Remove `WOLF` from the import and delete `drawWolf`.
  - Replace the enemies line in `drawables` with:

```js
      ...room.enemies.filter(inView).map((e) => ({
        bottom: e.y + e.h,
        draw: () => e.sprites().forEach((s) => r.sprite(s.name, s.x, s.y, s.alpha)),
      })),
```

- [ ] **Step 6: Run the full suite; all pass.** `grep -n "case 'wolf'\|WOLF.heartDropChance" src/game/room.js` returns nothing.

- [ ] **Step 7: Commit:** `git commit -m "refactor: enemy registry; enemies draw themselves generically"`.

### Task 12: Maugrim and stars sprites; 32×32 support in the sprite tools

**Files:**
- Create: `src/art/bosses.js`
- Modify: `src/art/index.js`, `src/art/items.js`, `tests/art.test.js`, `.claude/skills/drawing-sprites/SKILL.md`, `.claude/skills/drawing-sprites/preview.mjs`, `index.html` (`MODULES`), `sprites.html` (only if it lists groups by hand)

**Interfaces:**
- Produces:
  - `BOSS_SPRITES` holds `maugrim_{down,up,right}_{0,1}`, each 32×32, with `maugrim_left_{0,1}` as `{ mirrorOf: 'maugrim_right_N' }`.
  - `SPRITE_GROUPS.Bosses`.
  - `stars` (8×8) in `ITEM_SPRITES`.
- **Maugrim design** (placeholder boss, kid-friendly):
  - The captain of the Witch's wolves.
  - Clearly a wolf of the same family as the existing `wolf_*` sprites, but twice the size, darker charcoal grey, with a shaggy ruff and an ice-blue collar so he reads as "the boss".
  - Stern brows, no bared teeth or blood.
  - Paws on row 31; the 28×24 collision box sits at offset (2, 8), so the body fills roughly the bottom 24 rows.
  - Walk frames 0/1 differ in the legs.
  - Facing down/up/right as the wolves do.
- **Stars:** a small dizzy-stars cluster (2–3 yellow `Y`/`y` stars with a `k` outline), readable on snow.

- [ ] **Step 1: Failing test.** In `tests/art.test.js` `REQUIRED`, add:

```js
  '32x32': ['maugrim_down_0', 'maugrim_down_1', 'maugrim_up_0', 'maugrim_up_1', 'maugrim_right_0', 'maugrim_right_1', 'maugrim_left_0', 'maugrim_left_1'],
```

and add `'stars'` to the `'8x8'` list. Run `node --test tests/art.test.js`; it fails.

- [ ] **Step 2: Wire the new art group.** Create `src/art/bosses.js`:

```js
// Bosses: 32x32 sprites (a 2x2-tile footprint). Paws on the bottom row.
// Left-facing frames mirror the right-facing ones.
export const BOSS_SPRITES = {
  // maugrim_* drawn in Step 4
};
```

Then:
- In `src/art/index.js`, import it, spread it into `SPRITES`, and add `Bosses: Object.keys(BOSS_SPRITES)` to `SPRITE_GROUPS`.
- Add `'art/bosses.js',` to `MODULES` in `index.html`.
- If `sprites.html` hard-codes the group names, add `Bosses` there too. If it loops over `SPRITE_GROUPS`, leave it alone.

- [ ] **Step 3: Teach the sprite tools about 32×32.**
  - In `.claude/skills/drawing-sprites/SKILL.md`, add a conventions-table row: `| Bosses | 32×32 in `src/art/bosses.js` (2×2-tile footprint). Paws on row 31. Same family look as the regular enemy, but bigger and with a clear "boss" mark. |`. Also change the opening sentence's "16×16 string grids" to "string grids (16×16 for most sprites, 32×32 for bosses)".
  - In `preview.mjs`, extend the size check after the Characters check:

```js
  if ((SPRITE_GROUPS.Bosses ?? []).includes(name) && (s.width !== 32 || s.height !== 32)) notes.push('bosses must be 32x32; count the rows and columns');
```

  - In the in-game strip, give each cast member as many 16 px columns as it is wide, and stand anything 16 px or taller on the ground line. Replace the `cast.forEach` block and the `cols` line with:

```js
  const span = (n) => Math.max(1, Math.ceil(cache.get(n).width / 16));
  const cols = Math.max(4, cast.reduce((sum, n) => sum + span(n), 0) + 2), rows = 3;
```

```js
  let col = 1;
  cast.forEach((n) => {
    const img = cache.get(n);
    const cells = span(n);
    // Characters and bosses stand on the bottom of row 1 (snow) and row 2 (path); small items sit centred.
    const ox = col * 16 * SZ + (cells * 16 - img.width) / 2 * SZ;
    const lift = img.height >= 16 ? 16 - img.height : (16 - img.height) / 2;
    for (const row of [1, 2]) sx.drawImage(img, ox, (row * 16 + lift) * SZ, img.width * SZ, img.height * SZ);
    col += cells;
  });
```

  (The `cols` line must still come before the canvas is sized. Keep the snow/path background loop as it is.)

- [ ] **Step 4: Draw the sprites.** Follow the `drawing-sprites` skill loop. Preview with `node .claude/skills/drawing-sprites/preview.mjs maugrim_ stars wolf_down_0 --out <scratchpad>/maugrim.png`, read the PNG, and repeat until:
  - Maugrim reads as a big boss wolf next to the regular wolf and Lucy;
  - all four directions read correctly and the walk frames differ;
  - the stars read as dizzy stars.

  The preview must print `sprites.html: ok`.

- [ ] **Step 5: Run the full suite; all pass.**

- [ ] **Step 6: Commit:** `git commit -m "art: Maugrim (32x32 boss) and dizzy stars; sprite tools handle bosses"`. Report the final preview PNG path.

### Task 13: The Boss class, Maugrim's settings, and footprint validation

**Files:**
- Create: `src/game/boss.js`, `tests/boss.test.js`
- Modify: `src/config.js`, `src/game/enemies.js`, `src/game/roomdef.js`, `index.html` (`MODULES`), `tests/roomdef.test.js`

**Interfaces:**
- Consumes: the enemy contract and `ENEMY_TYPES` (Task 11), and the `maugrim_*`/`stars` sprites (Task 12).
- Produces:
  - `BOSSES.maugrim` and `BOSS_BAR` (config).
  - `class Boss`, which follows the enemy contract and adds:
    - `constructor(kind, x, y, rng)` and `static atTile(kind, col, row, rng)`;
    - fields `name`, `health`, `maxHealth`, `state` (`'idle' | 'stalk' | 'windup' | 'charge' | 'stunned' | 'recover' | 'fleeing'`), `chargeDir`, `timer`;
    - getters `awake` and `phase2`.
  - `ENEMY_TYPES.maugrim`.

- [ ] **Step 1: Failing tests.** Create `tests/boss.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Boss } from '../src/game/boss.js';
import { ENEMY_TYPES } from '../src/game/enemies.js';
import { BOSSES, STEP, TILE } from '../src/config.js';
import { gridSolid, run } from './helpers.js';

const M = BOSSES.maugrim;
// 20 x 12 tiles of open floor inside a wall.
const FIELD = gridSolid([
  '####################',
  ...Array.from({ length: 10 }, () => '#' + '.'.repeat(18) + '#'),
  '####################',
]);
const at = (x, y) => ({ center: () => ({ x, y }) });
const FAR = at(5000, 5000);
const MID = () => 0.5; // stalk time = halfway between min and max

function bossAt(col = 8, row = 5) {
  return Boss.atTile('maugrim', col, row, MID);
}

/** Step until the state changes (or give up after `max` steps). */
function until(boss, player, state, max = 600) {
  for (let i = 0; i < max && boss.state !== state; i++) boss.update(STEP, player, FIELD);
  return boss.state;
}

test('Maugrim fills a 2x2 footprint with his box at the bottom centre', () => {
  const b = bossAt(8, 5);
  assert.deepEqual([b.w, b.h], [M.box.w, M.box.h]);
  assert.equal(b.x, 8 * TILE + (2 * TILE - M.box.w) / 2);
  assert.equal(b.y + b.h, 7 * TILE, 'feet on the bottom of the second row');
  assert.deepEqual([b.health, b.maxHealth, b.damage, b.boss, b.kind, b.name], [M.health, M.health, M.damage, true, 'maugrim', 'Maugrim']);
  assert.deepEqual(ENEMY_TYPES.maugrim.footprint, { cols: 2, rows: 2 });
  assert.equal(ENEMY_TYPES.maugrim.boss, true);
  assert.equal(ENEMY_TYPES.maugrim.heartDropChance, 0);
});

test('he sleeps until Lucy comes within wakeRadius, then stalks toward her', () => {
  const b = bossAt();
  run(60, () => b.update(STEP, FAR, FIELD));
  assert.deepEqual([b.state, b.awake], ['idle', false]);
  const c = b.center();
  const lucy = at(c.x - M.wakeRadius + 1, c.y);
  b.update(STEP, lucy, FIELD);
  assert.deepEqual([b.state, b.awake], ['stalk', true]);
  const x0 = b.x;
  run(30, () => b.update(STEP, lucy, FIELD));
  assert.ok(Math.abs(x0 - b.x - M.stalkSpeed * 0.5) < 0.6, `stalked ${x0 - b.x}px`);
  assert.equal(b.facing, 'left');
});

test('after stalking he winds up, locking a straight charge toward Lucy', () => {
  const b = bossAt();
  const c = b.center();
  const lucy = at(c.x + 30, c.y + 150); // well below him (past the wall), so he can't reach her while stalking
  b.update(STEP, lucy, FIELD);
  const stalkSteps = Math.ceil((M.stalkMinTime + 0.5 * (M.stalkMaxTime - M.stalkMinTime)) / STEP);
  run(stalkSteps - 2, () => b.update(STEP, lucy, FIELD));
  assert.equal(b.state, 'stalk');
  assert.equal(until(b, lucy, 'windup', 5), 'windup');
  assert.equal(b.chargeDir, 'down');
  const [x0, y0] = [b.x, b.y];
  run(Math.floor(M.windupTime / STEP) - 1, () => b.update(STEP, at(0, 0), FIELD)); // Lucy moves; direction stays
  assert.deepEqual([b.state, b.chargeDir, b.x, b.y], ['windup', 'down', x0, y0]);
});

test('a charge into a wall stuns him, then he stalks again', () => {
  const b = bossAt(8, 5);
  const lucy = at(b.center().x, 1000); // far below, past the wall
  b.state = 'windup';
  b.chargeDir = 'down';
  b.timer = 0;
  b.update(STEP, lucy, FIELD);
  assert.equal(b.state, 'charge');
  assert.equal(until(b, lucy, 'stunned', 200), 'stunned');
  assert.equal(b.y + b.h, 11 * TILE, 'stopped against the wall');
  assert.ok(b.sprites().some((s) => s.name === 'stars'), 'dizzy stars while stunned');
  run(Math.ceil(M.stunTime / STEP) + 1, () => b.update(STEP, lucy, FIELD));
  assert.equal(b.state, 'stalk');
});

test('a charge that runs its full time without a wall ends in a short recovery', () => {
  const b = bossAt(1, 5);
  const lucy = at(2000, b.center().y);
  b.state = 'windup';
  b.chargeDir = 'right';
  b.timer = 0;
  b.update(STEP, lucy, FIELD);
  const x0 = b.x;
  assert.equal(until(b, lucy, 'recover', 200), 'recover');
  assert.ok(Math.abs(b.x - x0 - M.chargeSpeed * M.chargeMaxTime) < M.chargeSpeed * STEP * 2);
  run(Math.ceil(M.recoverTime / STEP) + 1, () => b.update(STEP, lucy, FIELD));
  assert.equal(b.state, 'stalk');
});

test('at half health he enters phase 2: shorter wind-up, faster charge', () => {
  const b = bossAt(1, 5);
  assert.equal(b.phase2, false);
  b.health = M.health / 2;
  assert.equal(b.phase2, true);
  const lucy = at(2000, b.center().y);
  b.state = 'stalk';
  b.timer = 0;
  b.update(STEP, lucy, FIELD);
  assert.equal(b.state, 'windup');
  assert.ok(Math.abs(b.timer - M.windupTimePhase2) < 1e-9);
  b.timer = 0;
  b.update(STEP, lucy, FIELD);
  const x0 = b.x;
  b.update(STEP, lucy, FIELD);
  assert.ok(Math.abs(b.x - x0 - M.chargeSpeedPhase2 * STEP) < 1e-6);
});

test('hits flash him, wake him, never knock him back, and land once per flash', () => {
  const b = bossAt();
  const [x0, y0] = [b.x, b.y];
  assert.equal(b.hurt(2, 0, 0), true);
  assert.deepEqual([b.health, b.state, b.x, b.y], [M.health - 2, 'stalk', x0, y0]);
  assert.equal(b.hurt(2, 0, 0), false, 'still flashing');
  assert.equal(b.sprites()[0].alpha, 0.5);
  run(Math.ceil(M.hurtTime / STEP) + 1, () => b.update(STEP, FAR, FIELD));
  assert.equal(b.hurt(2, 0, 0), true);
});

test('when beaten he runs away through walls, fading, harmless, then is removed', () => {
  const b = bossAt(8, 5);
  b.health = 1;
  b.hurt(1, 0, 0);
  assert.deepEqual([b.state, b.defeated, b.dead, b.awake], ['fleeing', true, false, false]);
  assert.equal(b.hurt(5, 0, 0), false, "can't be hit while fleeing");
  const lucy = at(b.center().x - 100, b.center().y);
  const x0 = b.x;
  run(10, () => b.update(STEP, lucy, FIELD));
  assert.ok(b.x > x0, 'runs away from Lucy');
  assert.ok(b.sprites()[0].alpha < 1, 'fading');
  run(Math.ceil(M.fleeTime / STEP) + 1, () => b.update(STEP, lucy, FIELD));
  assert.equal(b.dead, true);
});

test('Maugrim draws the right sprite for his facing, offset to his box', () => {
  const b = bossAt();
  const [s] = b.sprites();
  assert.deepEqual(s, { name: 'maugrim_down_0', x: b.x - M.spriteOffset.x, y: b.y - M.spriteOffset.y, alpha: 1 });
});
```

In `tests/roomdef.test.js`, add (import `bigMap` if not already):

```js
test('a boss needs its whole 2x2 footprint inside the map and on open floor', () => {
  const map = bigMap(20, 12);
  assert.deepEqual(validateRoomDef(testRoomDef({ map, entities: [{ type: 'maugrim', x: 5, y: 5 }] })), []);
  assert.match(validateRoomDef(testRoomDef({ map, entities: [{ type: 'maugrim', x: 18, y: 5 }] })).join(), /on a solid tile/);
  assert.match(validateRoomDef(testRoomDef({ map, entities: [{ type: 'maugrim', x: 19, y: 5 }] })).join(), /outside the map|on a solid tile/);
  assert.match(validateRoomDef(testRoomDef({ map, entities: [{ type: 'maugrim', x: 5, y: 11 }] })).join(), /outside the map/);
});
```

(In `bigMap(20, 12)` column 19 is the tree border, so footprint (18, 5) touches it; (5, 11) puts the bottom row at y = 12, outside the map.)

Run; confirm failures.

- [ ] **Step 2: Config.** Add to `src/config.js`:

```js
// Bosses: one entry per boss, used by src/game/boss.js. The 32x32 sprite covers a 2x2-tile footprint.
export const BOSSES = {
  maugrim: {
    name: 'Maugrim',
    sprite: 'maugrim',
    footprint: { cols: 2, rows: 2 },
    box: { w: 28, h: 24 }, // centred, feet on the bottom of the footprint
    spriteOffset: { x: 2, y: 8 },
    health: 12,
    damage: 2, // one full heart
    hurtTime: 0.35,
    wakeRadius: 96,
    stalkSpeed: 30,
    stalkMinTime: 1.5,
    stalkMaxTime: 2.5,
    windupTime: 0.7,
    windupTimePhase2: 0.45,
    chargeSpeed: 140,
    chargeSpeedPhase2: 180,
    chargeMaxTime: 1.2,
    stunTime: 1.0,
    recoverTime: 0.4,
    fleeSpeed: 90,
    fleeTime: 0.8,
    shake: 1, // px the wind-up wobbles left and right
    walkFrameTime: 0.2,
  },
};
export const BOSS_BAR = { height: 12, barX: 70, barWidth: 176, barHeight: 4 }; // strip under the HUD
```

- [ ] **Step 3: Write `src/game/boss.js`:**

```js
import { TILE, BOSSES } from '../config.js';
import { moveAndSlide } from '../engine/collision.js';
import { DIRS, facingFromVector } from './direction.js';

/**
 * A big enemy with a health bar and a charge pattern. Each boss is a BOSSES entry plus sprites.
 * idle → (Lucy near) stalk → windup → charge → stunned (hit a wall) or recover → stalk …
 * At half health the wind-up gets shorter and the charge faster. Beaten: runs off, fading.
 */
export class Boss {
  constructor(kind, x, y, rng = Math.random) {
    this.cfg = BOSSES[kind];
    this.kind = kind;
    this.name = this.cfg.name;
    this.boss = true;
    this.x = x;
    this.y = y;
    this.w = this.cfg.box.w;
    this.h = this.cfg.box.h;
    this.rng = rng;
    this.maxHealth = this.cfg.health;
    this.health = this.cfg.health;
    this.damage = this.cfg.damage;
    this.state = 'idle';
    this.timer = 0;
    this.facing = 'down';
    this.chargeDir = 'down';
    this.hurtTimer = 0;
    this.dead = false;
    this.moving = false;
    this.animTime = 0;
  }

  static atTile(kind, col, row, rng) {
    const { footprint, box } = BOSSES[kind];
    return new Boss(
      kind,
      col * TILE + (footprint.cols * TILE - box.w) / 2,
      row * TILE + footprint.rows * TILE - box.h,
      rng,
    );
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  get defeated() {
    return this.state === 'fleeing' || this.dead;
  }

  /** Awake and fighting: the health bar shows. */
  get awake() {
    return this.state !== 'idle' && !this.defeated;
  }

  get phase2() {
    return this.health <= this.maxHealth / 2;
  }

  update(dt, player, isSolidAt) {
    if (this.dead) return;
    const c = this.cfg;
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.timer -= dt;
    this.moving = false;
    const me = this.center();
    const you = player.center();
    const dx = you.x - me.x;
    const dy = you.y - me.y;
    const dist = Math.hypot(dx, dy);

    switch (this.state) {
      case 'idle':
        if (dist <= c.wakeRadius) this.startStalk();
        break;
      case 'stalk':
        if (dist > 0) {
          this.facing = facingFromVector(dx, dy);
          this.walk((dx / dist) * c.stalkSpeed * dt, (dy / dist) * c.stalkSpeed * dt, dt, isSolidAt);
        }
        if (this.timer <= 0) {
          this.state = 'windup';
          this.chargeDir = facingFromVector(dx, dy);
          this.facing = this.chargeDir;
          this.timer = this.phase2 ? c.windupTimePhase2 : c.windupTime;
        }
        break;
      case 'windup':
        if (this.timer <= 0) {
          this.state = 'charge';
          this.timer = c.chargeMaxTime;
        }
        break;
      case 'charge': {
        const d = DIRS[this.chargeDir];
        const step = (this.phase2 ? c.chargeSpeedPhase2 : c.chargeSpeed) * dt;
        const [x0, y0] = [this.x, this.y];
        this.walk(d.x * step, d.y * step, dt, isSolidAt);
        const moved = Math.abs(this.x - x0) + Math.abs(this.y - y0);
        if (moved < step - 1e-6) {
          this.state = 'stunned';
          this.timer = c.stunTime;
        } else if (this.timer <= 0) {
          this.state = 'recover';
          this.timer = c.recoverTime;
        }
        break;
      }
      case 'stunned':
      case 'recover':
        if (this.timer <= 0) this.startStalk();
        break;
      case 'fleeing': {
        const len = dist || 1;
        this.facing = facingFromVector(-dx, -dy);
        this.x -= (dx / len) * c.fleeSpeed * dt; // straight through trees: he is only running away
        this.y -= (dy / len) * c.fleeSpeed * dt;
        this.moving = true;
        this.animTime += dt;
        if (this.timer <= 0) this.dead = true;
        break;
      }
    }
  }

  startStalk() {
    const c = this.cfg;
    this.state = 'stalk';
    this.timer = c.stalkMinTime + this.rng() * (c.stalkMaxTime - c.stalkMinTime);
  }

  walk(dx, dy, dt, isSolidAt) {
    const p = moveAndSlide(this, dx, dy, isSolidAt, 0);
    this.x = p.x;
    this.y = p.y;
    this.moving = true;
    this.animTime += dt;
  }

  /** Returns true if the hit landed. Bosses don't get knocked back; any hit wakes them. */
  hurt(amount) {
    if (this.defeated || this.hurtTimer > 0) return false;
    if (this.state === 'idle') this.startStalk();
    this.health = Math.max(0, this.health - amount);
    this.hurtTimer = this.cfg.hurtTime;
    if (this.health === 0) {
      this.state = 'fleeing';
      this.timer = this.cfg.fleeTime;
    }
    return true;
  }

  sprites() {
    const c = this.cfg;
    const frame = this.moving ? Math.floor(this.animTime / c.walkFrameTime) % 2 : 0;
    const shake = this.state === 'windup' ? (Math.floor(this.timer * 30) % 2 ? c.shake : -c.shake) : 0;
    let alpha = this.hurtTimer > 0 ? 0.5 : 1;
    if (this.state === 'fleeing') alpha = Math.max(0, this.timer / c.fleeTime);
    const x = this.x - c.spriteOffset.x + shake;
    const y = this.y - c.spriteOffset.y;
    const list = [{ name: `${c.sprite}_${this.facing}_${frame}`, x, y, alpha }];
    if (this.state === 'stunned') list.push({ name: 'stars', x: x + 12, y: y - 4, alpha: 1 });
    return list;
  }
}
```

Note the shake in the wind-up test: the test checks `b.x`/`b.y`, which never shake (only the sprite position does).

- [ ] **Step 4: Registry and footprints.**
  - In `src/game/enemies.js`, import `BOSSES` from config and `Boss` from `./boss.js`, then add to `ENEMY_TYPES`:

```js
  maugrim: { create: (col, row, rng) => Boss.atTile('maugrim', col, row, rng), footprint: BOSSES.maugrim.footprint, heartDropChance: 0, boss: true },
```

  - In `src/game/roomdef.js`'s entity loop, replace the `inside` and solid-tile lines with a footprint check:

```js
    const fp = ENEMY_TYPES[e.type]?.footprint ?? { cols: 1, rows: 1 };
    const cells = [];
    for (let dy = 0; dy < fp.rows; dy++) for (let dx = 0; dx < fp.cols; dx++) cells.push([e.x + dx, e.y + dy]);
    const inside = Number.isInteger(e.x) && Number.isInteger(e.y) &&
      cells.every(([x, y]) => x >= 0 && x < width && y >= 0 && y < rowCount);
    if (!inside) errors.push(`${label} at ${e.x},${e.y} is outside the map`);
    else if (cells.some(([x, y]) => legend[map[y][x]]?.solid ?? true)) errors.push(`${label} at ${e.x},${e.y} is on a solid tile`);
```

  - Add `'game/boss.js',` to `MODULES`.

- [ ] **Step 5: Run the full suite; all pass.** If a boss test is off by a step because of timer rounding, fix the test's step count, not the timing in `BOSSES`. Explain any test change in the report.

- [ ] **Step 6: Commit:** `git commit -m "feat: generic Boss with a charge pattern and phase 2; Maugrim registered"`.

### Task 14: Bosses in the room: defeat hook, health bar, death message

**Files:**
- Modify: `src/game/room.js`, `src/game/hud.js`, `src/game/scenes/play.js`, `tests/room.test.js`, `tests/hud.test.js`, `tests/scenes-game.test.js`

**Interfaces:**
- Consumes: `Boss` and `ENEMY_TYPES.maugrim` (Task 13), `Room#hitEnemy` (Task 6), `BOSS_BAR`.
- Produces:
  - Hook `onBossDefeated(room, boss)`, which fires once when the defeating hit lands.
  - `Room#activeBoss()`, which returns the awake boss or `null`.
  - `drawHud` draws the boss bar while a boss is awake.
  - The death overlay text is "Ouch! Try again...".

- [ ] **Step 1: Failing tests.**

`tests/room.test.js` (import `bigMap`):

```js
function roomWithMaugrim(hooks = {}) {
  const room = new Room(testRoomDef({ map: bigMap(20, 12), entities: [{ type: 'maugrim', x: 10, y: 5 }], hooks }), { rng: () => 0.5 });
  const boss = room.enemies[0];
  const p = room.player;
  p.facing = 'right';
  p.x = boss.x - p.w - 2;
  p.y = boss.y + 4;
  return { room, boss, p };
}

test('beating a boss fires onBossDefeated once, before onEnemiesCleared, with no heart drop', () => {
  const order = [];
  const { room, boss } = roomWithMaugrim({
    onBossDefeated: (r, b) => order.push(['boss', b.name]),
    onEnemiesCleared: () => order.push(['cleared']),
  });
  boss.health = 1;
  room.update(STEP, press('attack'));
  assert.deepEqual(order, [['boss', 'Maugrim'], ['cleared']]);
  assert.equal(room.pickups.length, 0);
  assert.equal(room.enemiesRemaining(), 0);
  run(Math.ceil(BOSSES.maugrim.fleeTime / STEP) + 2, () => room.update(STEP, NONE));
  assert.equal(room.enemies.length, 0, 'removed after running off');
  assert.equal(order.length, 2);
});

test('a fleeing boss does no contact damage', () => {
  const { room, boss, p } = roomWithMaugrim();
  boss.health = 1;
  room.update(STEP, press('attack'));
  boss.x = p.x;
  boss.y = p.y;
  room.update(STEP, NONE);
  assert.equal(p.health, PLAYER.maxHealth);
});

test('a boss hurts Lucy for a full heart on contact', () => {
  const { room, boss, p } = roomWithMaugrim();
  boss.x = p.x;
  boss.y = p.y;
  room.update(STEP, NONE);
  assert.equal(p.health, PLAYER.maxHealth - BOSSES.maugrim.damage);
});

test('activeBoss is the awake boss, or null', () => {
  const { room, boss } = roomWithMaugrim();
  boss.state = 'idle';
  assert.equal(room.activeBoss(), null);
  boss.state = 'stalk';
  assert.equal(room.activeBoss(), boss);
});
```

(Add `BOSSES` to the config import.)

`tests/hud.test.js` (import `bigMap`, `BOSS_BAR`, `HUD_HEIGHT`):

```js
function hudCalls(room) {
  const calls = [];
  const r = {
    rect: (x, y, w, h, color) => calls.push({ kind: 'rect', x, y, w, h, color }),
    text: (str, x, y) => calls.push({ kind: 'text', str, x, y }),
    sprite: (name, x, y) => calls.push({ kind: 'sprite', name, x, y }),
  };
  drawHud(r, room);
  return calls;
}

test('the boss bar shows under the HUD only while a boss is awake, filled by its health', () => {
  const room = new Room(testRoomDef({ map: bigMap(20, 12), entities: [{ type: 'maugrim', x: 10, y: 5 }] }));
  const boss = room.enemies[0];
  assert.ok(!hudCalls(room).some((c) => c.str === 'Maugrim'));
  boss.state = 'stalk';
  boss.health = boss.maxHealth / 2;
  const calls = hudCalls(room);
  assert.ok(calls.some((c) => c.kind === 'text' && c.str === 'Maugrim' && c.y >= HUD_HEIGHT));
  const fill = calls.find((c) => c.kind === 'rect' && c.color === '#d6324a');
  assert.equal(fill.w, BOSS_BAR.barWidth / 2);
  assert.ok(fill.y >= HUD_HEIGHT && fill.y < HUD_HEIGHT + BOSS_BAR.height);
});
```

`tests/scenes-game.test.js`: if any test asserts the old death text, change it to `'Ouch! Try again...'`. Otherwise add no test, since the render text is checked in the browser.

Run; confirm failures.

- [ ] **Step 2: Room.**
  - In `src/game/room.js`, extend `hitEnemy`:

```js
  /** Damage an enemy; returns true if the hit landed. Handles what a defeat leaves behind. */
  hitEnemy(enemy, damage, fromX, fromY) {
    const landed = enemy.hurt(damage, fromX, fromY);
    if (landed && enemy.defeated) {
      if (enemy.boss) this.def.hooks?.onBossDefeated?.(this, enemy);
      else this.dropLoot(enemy);
    }
    return landed;
  }
```

  (`hurt` returns true only once at the defeating hit, and false while fleeing, so the hook fires once.)
  - Make sure the cleared check runs after the hit checks in `update`; it already does. That order is what puts `onBossDefeated` before `onEnemiesCleared`.
  - Add `activeBoss()` to the engine API section:

```js
  /** The boss that is awake and fighting (its health bar shows), or null. */
  activeBoss() {
    return this.enemies.find((e) => e.boss && e.awake) ?? null;
  }
```

- [ ] **Step 3: HUD.** In `src/game/hud.js`, import `BOSS_BAR` and `HUD_HEIGHT`. At the end of `drawHud` add:

```js
  const boss = room.activeBoss();
  if (boss) drawBossBar(r, boss);
```

and the function:

```js
/** A dark strip just under the HUD: the boss's name and a red health bar. */
function drawBossBar(r, boss) {
  const y = HUD_HEIGHT;
  const { height, barX, barWidth, barHeight } = BOSS_BAR;
  r.rect(0, y, VIEW_WIDTH, height, 'rgba(16, 20, 31, 0.85)');
  r.text(boss.name, 6, y + 2, { color: '#e8f0f8' });
  const barY = y + (height - barHeight) / 2;
  r.rect(barX, barY, barWidth, barHeight, '#3a1018');
  r.rect(barX, barY, (barWidth * boss.health) / boss.maxHealth, barHeight, '#d6324a');
}
```

- [ ] **Step 4: Death text.** In `src/game/scenes/play.js`'s `render`, change the overlay text to `'Ouch! Try again...'`.

- [ ] **Step 5: Run the full suite; all pass.**

- [ ] **Step 6: Commit:** `git commit -m "feat: boss defeat hook, boss health bar, gentler death message"`.

### Task 15: Maugrim guards Lantern Waste; final wrap-up

**Files:**
- Modify: `src/rooms/room1-lantern-waste.js`, `tests/rooms.test.js`, `PLAYTEST.md`, `README.md`, `CLAUDE.md`, engine spec, `index.html` (`VERSION`)

- [ ] **Step 1: Rewrite the completion test first.** In `tests/rooms.test.js`, replace `Lantern Waste can be completed` with:

```js
test('Lantern Waste: find the sword, beat Maugrim, take his key, open the gate', () => {
  const room = new Room(lanternWaste, { rng: () => 0.99 });
  assert.equal(room.takeDialogue().speaker, 'Lucy');
  const wolves = room.enemies.filter((e) => e.kind === 'wolf');
  const maugrim = room.enemies.find((e) => e.kind === 'maugrim');
  assert.equal(wolves.length, 5);
  assert.ok(maugrim, 'Maugrim guards the gate');
  for (const w of wolves) w.dead = true; // the wolves no longer matter for the key
  room.update(STEP, NONE);
  assert.equal(room.player.hasKey, false);
  assert.deepEqual(room.pickups.filter((i) => i.kind === 'key'), []);

  const p = room.player;
  p.x = 15 * TILE + 2; // the sword on the path
  p.y = 10 * TILE + 2;
  room.update(STEP, NONE);
  assert.equal(p.weapon, 'sword');

  p.facing = 'right';
  p.x = maugrim.x - p.w - 2;
  p.y = maugrim.y + 4;
  maugrim.health = 2; // one sword hit left
  room.update(STEP, fakeInput({ pressed: ['attack'] }));
  assert.equal(maugrim.defeated, true);
  const said = room.takeDialogue();
  assert.equal(said.speaker, 'Lucy');
  assert.match(said.lines.join(' '), /ran/);
  const key = room.pickups.find((i) => i.kind === 'key');
  assert.ok(key, 'the key drops where Maugrim stood');

  run(Math.ceil(0.8 / STEP) + 2, () => room.update(STEP, NONE)); // he runs off
  p.x = key.x;
  p.y = key.y;
  room.update(STEP, NONE);
  assert.equal(p.hasKey, true);

  p.x = 24 * TILE + 2; // tile above the gate at (24, 21)
  p.y = 20 * TILE + 2;
  run(10, () => room.update(STEP, fakeInput({ down: ['down'] })));
  run(Math.ceil(DOOR_OPEN_TIME / STEP) + 1, () => room.update(STEP, NONE));
  assert.equal(room.completed, true);
});

test('Mr. Tumnus warns about Maugrim and the sword', () => {
  const room = new Room(lanternWaste, { attempt: 2 });
  const p = room.player;
  p.x = 8 * TILE + 2;
  p.y = 4 * TILE + 2;
  p.facing = 'right';
  room.update(STEP, fakeInput({ pressed: ['interact'] }));
  const lines = room.takeDialogue().lines.join(' ');
  assert.match(lines, /Maugrim/);
  assert.match(lines, /sword/);
});
```

Run `node --test tests/rooms.test.js`. It fails because Room 1 has no Maugrim yet.

- [ ] **Step 2: Rework Room 1** in `src/rooms/room1-lantern-waste.js`. The map is unchanged.
  - Add `{ type: 'maugrim', x: 22, y: 17 }` to `entities`.
  - Set Tumnus's dialogue to:

```js
      dialogue: [
        'Oh! A Daughter of Eve, here in Narnia! I am Mr. Tumnus.',
        "Careful! The White Witch's wolves are prowling these woods, and their captain, Maugrim, guards the old gate.",
        'They say a sword lies along the path. You will want it before you go near him!',
      ],
```

  - Replace the `onEnemiesCleared` hook with:

```js
    onBossDefeated(room, boss) {
      const c = boss.center();
      room.dropItem('key', c.x, c.y);
      room.say('Lucy', ['Maugrim ran away! And he dropped a key...']);
      room.npc('tumnus').setDialogue(['You chased off Maugrim! How brave you are. Hurry along now!']);
    },
```

  - Update the file's header comment to describe the layout: the wardrobe top-left, the sword on the path, the bow in the top-right nook, and Maugrim at the gate bottom-right.

- [ ] **Step 3: Run the full suite; all pass.**

- [ ] **Step 4: Update the docs.**
  - **Engine spec:**
    - Enemies section: the `ENEMY_TYPES` registry, the enemy contract (`defeated`/`dead`/`sprites()`), and footprints.
    - A **Bosses** section summarising the `Boss` pattern and table. Note the ruling that a hit also wakes a sleeping boss.
    - Room API: `dropItem(kind, x, y)`. Hooks: `onBossDefeated(room, boss)`.
    - Entity types: `maugrim`.
    - HUD: the boss bar.
    - Death text: "Ouch! Try again...".
    - Architecture tree: add `boss.js` and `art/bosses.js`.
    - Remove bosses from Out of scope, if listed.
  - **`CLAUDE.md`, Rooms paragraph:** hooks include `onBossDefeated`. Add one line: "Enemies (including bosses) are registered in `ENEMY_TYPES` in `src/game/enemies.js`; a new enemy is a class + sprites + one registry line." In Art, add: "Bosses are 32×32 in `src/art/bosses.js`."
  - **`README.md`:** in the room-format section, add the `maugrim` entity, 2×2 tiles from its x, y.
  - **`PLAYTEST.md` Room 1:** rewrite it for the new story.
    - Tumnus mentions Maugrim and the sword.
    - Maugrim sleeps until Lucy is close; then the health bar appears.
    - He stalks, shakes, and charges in a straight line.
    - Charging into a tree stuns him, with stars.
    - Below half health he winds up faster and charges harder.
    - Each hit flashes him.
    - When beaten he runs off fading, Lucy speaks, and the key appears where he stood.
    - Clearing the wolves gives nothing.
    - Losing all hearts shows "Ouch! Try again..." and restores Maugrim and the weapons Lucy entered with.
  - **Memory:** none needed. The room-2 backlog's "enemy-type registry" item is now done. Note this in the report so the controller can update memory.
- [ ] **Step 5: Bump** `VERSION` to `'2026-11-23d'`.

- [ ] **Step 6: Browser check.** Use the scratch driver; don't commit it. Run on keyboard at 1280×800 and on a touch phone in landscape.
  - Walk to Maugrim with the sword. He wakes and the bar appears.
  - Screenshot the wind-up, the charge, and a wall stun with stars.
  - Beat him (using `localStorage`/console help is fine to speed it up). Check the fade-out, Lucy's line, the key, and the gate.
  - Die once on purpose and check the death text.
  - Read every screenshot. The console must be clean.

- [ ] **Step 7: Commit:** `git commit -m "feat: Maugrim guards the gate of Lantern Waste"`.
