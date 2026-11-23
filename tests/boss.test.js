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
  b.startStalk(); // Lucy is outside his wake radius, so wake him by hand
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

test('the dizzy stars sit over the side his head is on', () => {
  const b = bossAt(8, 5);
  b.state = 'stunned';
  const starsX = (facing) => {
    b.facing = facing;
    const list = b.sprites();
    return list.find((s) => s.name === 'stars').x - list[0].x;
  };
  assert.ok(starsX('left') < starsX('down'));
  assert.ok(starsX('down') < starsX('right'));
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

test('the dizzy stars centre over the boss when the config has no starsX', () => {
  const b = bossAt();
  b.state = 'stunned';
  const saved = M.starsX;
  delete M.starsX;
  try {
    const stars = b.sprites().find((s) => s.name === 'stars');
    const body = b.sprites()[0];
    assert.equal(stars.x - body.x, (2 * TILE - 8) / 2);
  } finally {
    M.starsX = saved;
  }
});
