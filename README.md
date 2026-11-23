# Through the Wardrobe

A small top-down adventure game based on *The Lion, the Witch and the Wardrobe*, made for a school project. The game is planned as five rooms, and Room 1 is built so far. Each room has a locked exit you have to earn the key for. A room can be bigger than one screen, in which case the view scrolls; one screen is the smallest size.

## Play it locally

The game is plain HTML and JavaScript, with nothing to install or build. Browsers won't load the game's modules from a file you double-click, so start a tiny local server from this folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The sprite preview page is at <http://localhost:8000/sprites.html>.

## Controls

| Action | Keys | Touch screen |
|---|---|---|
| Move | Arrow keys or WASD | D-pad (left) |
| Attack | Space | Attack button (right) |
| Switch weapon | Q | Swap button (right; appears once Lucy has two weapons) |
| Talk / next line | E or Enter | Talk button (right) |
| New game (title screen) | N | Talk |

On phones and tablets the touch controls appear by themselves (in either orientation). On a laptop they stay hidden.

## Run the tests

The tests use Node's built-in test runner (Node 22.7 or newer, no packages):

```sh
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && node --test
```

## Put it on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repo, open **Settings → Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.
3. After a minute the game is live at `https://<username>.github.io/<repo>/`.

**Updating the live game:** before pushing a change players will see, change `VERSION` near the bottom of `index.html` (for example to today's date plus a letter: `2026-11-24a`). Browsers then fetch the whole new version instead of mixing in old cached files. If you forget, nothing breaks: phones may just show the old version, or a mix of old and new files, for up to about 10 minutes.

## How it's organised

- `src/engine/` is reusable plumbing: input, drawing, sprites, collision, scenes and saving.
- `src/game/` covers Lucy, the wolves, NPCs, items, rooms, dialogue and screens.
- `src/art/` holds every sprite, drawn as text (one character per pixel).
- `src/rooms/` has one file per room. `index.js` sets the play order.
- `src/config.js` holds all the numbers worth tweaking: speeds, health, timings.

## Add a room

1. Copy `src/rooms/room1-lantern-waste.js` to `src/rooms/room2-<name>.js`.
2. Draw the map with characters: 11 to 44 rows of 16 to 64 characters, all the same length (one screen is 16×11; bigger maps scroll). `W` is the entrance, `X` is the locked exit, `T` a tree, `R` a rock, `L` a lamp-post, `.` snow, `,` path.
3. List the characters and enemies in `entities`, and add rules in `hooks`. For example, `onEnemiesCleared` can give the key, or `onBossDefeated` can drop it. A boss is an entity like `{ type: 'maugrim', x: 22, y: 17 }`: it covers 2×2 tiles from its x, y (all four must be open floor).
4. Import the room in `src/rooms/index.js` and add it to `ROOMS`.
5. Add the new file to `MODULES` in `index.html` (the tests remind you if you forget).
6. Run the tests and play it. A mistake in the map shows a readable error instead of the game.

## Edit a sprite

Sprites live in `src/art/` as arrays of strings, with one character per pixel. The colours for each character are in `src/art/palette.js`, and `.` is transparent. Open `sprites.html` to see your changes at a large size.

## Something's wrong?

- **Blank page or "Could not load the game":** you probably opened `index.html` directly. Use the local server above.
- **A red error screen:** it names the room or sprite with the problem and what's wrong with it.
- **Start over from room 1:** press **N** on the title screen.
- **Works locally but not on GitHub Pages:** filenames are case-sensitive once deployed, so `Room1.js` and `room1.js` are different files there. Match the case in every import exactly.
