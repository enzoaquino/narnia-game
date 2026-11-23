import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawRoom, heldWeaponSprite } from '../src/game/roomview.js';
import { Room } from '../src/game/room.js';
import { Player } from '../src/game/player.js';
import { testRoomDef, bigMap, fakeInput } from './helpers.js';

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

test('the held weapon is drawn on the melee hitbox, or as a bow in front of Lucy', () => {
  const p = Player.atTile(4, 4, 'right', { weapons: ['dagger', 'bow'], weapon: 'dagger' });
  assert.equal(heldWeaponSprite(p), null, 'nothing while not attacking');
  p.attackTimer = 0.1;
  const box = p.attackBox();
  assert.deepEqual(heldWeaponSprite(p), { name: 'dagger_right', x: box.x, y: box.y });
  p.weapon = 'bow';
  assert.equal(heldWeaponSprite(p).name, 'bow_right');
});

test('arrows in flight are drawn', () => {
  const room = new Room(testRoomDef());
  room.player.addWeapon('bow');
  room.update(1 / 60, fakeInput({ pressed: ['attack'] }));
  const r = fakeRenderer();
  drawRoom(r, room);
  assert.equal(r.calls.filter((c) => c.name === 'arrow_down').length, 1);
});
