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
