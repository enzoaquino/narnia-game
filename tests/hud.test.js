import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heartStates, drawHud } from '../src/game/hud.js';
import { Room } from '../src/game/room.js';
import { BOSS_BAR, HUD_HEIGHT } from '../src/config.js';
import { testRoomDef, bigMap } from './helpers.js';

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

test('heartStates turns half-heart health into heart icons', () => {
  assert.deepEqual(heartStates(6, 6), ['full', 'full', 'full']);
  assert.deepEqual(heartStates(5, 6), ['full', 'full', 'half']);
  assert.deepEqual(heartStates(3, 6), ['full', 'half', 'empty']);
  assert.deepEqual(heartStates(0, 6), ['empty', 'empty', 'empty']);
});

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
