import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Wolf, ENEMY_TYPES } from '../src/game/enemies.js';
import { WOLF, STEP, TILE } from '../src/config.js';
import { gridSolid, seqRng, run } from './helpers.js';

const FIELD = gridSolid([
  '############',
  '#..........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
]);
const FAR_AWAY = { center: () => ({ x: 5000, y: 5000 }) };

test('a wolf starts at full health, centered in its tile', () => {
  const w = Wolf.atTile(3, 3, seqRng([0]));
  assert.equal(w.x, 3 * TILE + 2);
  assert.equal(w.y, 3 * TILE + 2);
  assert.equal(w.health, WOLF.health);
  assert.equal(w.dead, false);
});

test('wanders in the direction chosen by rng when the player is far away', () => {
  // 0.3 * 5 options → index 1 = right; 0.99 makes the wander timer long
  const w = Wolf.atTile(3, 3, seqRng([0.3, 0.99]));
  const x0 = w.x;
  run(30, () => w.update(STEP, FAR_AWAY, FIELD));
  assert.ok(w.x > x0);
  assert.equal(w.state, 'wander');
  assert.equal(w.facing, 'right');
});

test('chases the player when within chaseRadius', () => {
  const w = Wolf.atTile(3, 3, seqRng([0]));
  const start = w.center();
  const target = { x: start.x + 40, y: start.y };
  const player = { center: () => target };
  run(10, () => w.update(STEP, player, FIELD));
  assert.equal(w.state, 'chase');
  assert.ok(Math.hypot(target.x - w.center().x, target.y - w.center().y) < 40);
});

test('does not walk through walls', () => {
  // 0.5 * 5 → index 2 = left
  const w = Wolf.atTile(1, 3, seqRng([0.5]));
  run(120, () => w.update(STEP, FAR_AWAY, FIELD));
  assert.equal(w.x, TILE);
});

test('a hit removes health and knocks back; hits during hurtTime are ignored', () => {
  const w = Wolf.atTile(5, 3, seqRng([0]));
  const x0 = w.x;
  assert.equal(w.hurt(1, w.x - 10, w.y + w.h / 2), true);
  assert.equal(w.health, WOLF.health - 1);
  assert.equal(w.hurt(1, 0, 0), false);
  run(5, () => w.update(STEP, FAR_AWAY, FIELD));
  assert.ok(w.x > x0, 'knocked to the right');
});

test('two hits defeat a wolf, and a defeated wolf stops', () => {
  const w = Wolf.atTile(5, 3, seqRng([0.3, 0.99]));
  w.hurt(1, 0, 0);
  run(Math.ceil(WOLF.hurtTime / STEP) + 1, () => w.update(STEP, FAR_AWAY, FIELD));
  assert.equal(w.hurt(1, 0, 0), true);
  assert.equal(w.dead, true);
  const x = w.x;
  run(10, () => w.update(STEP, FAR_AWAY, FIELD));
  assert.equal(w.x, x);
  assert.equal(w.hurt(1, 0, 0), false);
});

test('spriteName reflects facing', () => {
  const w = Wolf.atTile(3, 3, seqRng([0.3, 0.99]));
  w.update(STEP, FAR_AWAY, FIELD);
  assert.match(w.spriteName(), /^wolf_right_[01]$/);
});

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
