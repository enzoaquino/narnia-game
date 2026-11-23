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
