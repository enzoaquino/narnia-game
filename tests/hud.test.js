import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heartStates, drawHud } from '../src/game/hud.js';
import { Room } from '../src/game/room.js';
import { testRoomDef } from './helpers.js';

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
