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
