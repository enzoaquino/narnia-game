import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TitleScene } from '../src/game/scenes/title.js';
import { PlayScene } from '../src/game/scenes/play.js';
import { VictoryScene } from '../src/game/scenes/victory.js';
import { DialogueScene } from '../src/game/dialogue.js';
import { STEP, DEATH_PAUSE, PLAYER, BOSSES } from '../src/config.js';
import { testRoomDef, fakeInput, run, bigMap } from './helpers.js';

const NONE = fakeInput();
const press = (...pressed) => fakeInput({ pressed });

function fakeGame({ rooms = [testRoomDef({ id: 'a' }), testRoomDef({ id: 'b' })], saved = null } = {}) {
  const calls = [];
  return {
    rooms,
    rng: () => 0.99,
    calls,
    stored: saved,
    save: {
      load() { return this.owner.stored; },
      save(data) { this.owner.stored = data; },
      clear() { this.owner.stored = null; calls.push(['clear']); },
    },
    title: () => calls.push(['title']),
    start: (i) => calls.push(['start', i]),
    win: () => calls.push(['win']),
    init() { this.save.owner = this; return this; },
  }.init();
}

test('title resumes from a saved room', () => {
  const game = fakeGame({ saved: { roomIndex: 1 } });
  const title = new TitleScene(game);
  assert.equal(title.resumeIndex, 1);
  title.update(STEP, press('attack'));
  assert.deepEqual(game.calls, [['start', 1]]);
});

test('title ignores a save that points past the last room', () => {
  assert.equal(new TitleScene(fakeGame({ saved: { roomIndex: 9 } })).resumeIndex, 0);
});

test('title: N clears the save and starts from room 0', () => {
  const game = fakeGame({ saved: { roomIndex: 1 } });
  new TitleScene(game).update(STEP, press('newGame'));
  assert.deepEqual(game.calls, [['clear'], ['start', 0]]);
});

test('entering a room saves progress', () => {
  const game = fakeGame();
  new PlayScene(game, 1);
  assert.deepEqual(game.stored, { roomIndex: 1, weapons: ['dagger'], weapon: 'dagger' });
});

test('completing a room starts the next one; completing the last one wins', () => {
  const game = fakeGame();
  const first = new PlayScene(game, 0);
  first.room.completed = true;
  first.update(STEP, NONE);
  const last = new PlayScene(game, 1);
  last.room.completed = true;
  last.update(STEP, NONE);
  assert.deepEqual(game.calls, [['start', 1], ['win']]);
});

test('a dialogue request opens a DialogueScene on the stack', () => {
  const game = fakeGame({ rooms: [testRoomDef({ hooks: { onEnter: (r) => r.say('Lucy', ['Hi']) } })] });
  const play = new PlayScene(game, 0);
  const pushed = [];
  play.stack = { push: (s) => pushed.push(s) };
  play.update(STEP, NONE);
  assert.equal(pushed.length, 1);
  assert.ok(pushed[0] instanceof DialogueScene);
  assert.equal(pushed[0].speaker, 'Lucy');
});

test('a line spoken when a boss is beaten waits until he has run off', () => {
  const game = fakeGame({
    rooms: [testRoomDef({ map: bigMap(20, 12), entities: [{ type: 'maugrim', x: 10, y: 5 }], hooks: { onBossDefeated: (r) => r.say('Lucy', ['He ran!']) } })],
  });
  const play = new PlayScene(game, 0);
  const pushed = [];
  play.stack = { push: (s) => pushed.push(s) };
  const boss = play.room.enemies[0];
  const p = play.room.player;
  p.facing = 'right';
  p.x = boss.x - p.w - 2;
  p.y = boss.y + 4;
  boss.health = 1;
  play.update(STEP, press('attack'));
  assert.equal(boss.defeated, true);
  assert.equal(pushed.length, 0, 'still running off: no dialogue yet');
  run(Math.ceil(BOSSES.maugrim.fleeTime / STEP) + 2, () => play.update(STEP, NONE));
  assert.equal(pushed.length, 1);
  assert.equal(pushed[0].speaker, 'Lucy');
});

test('when the player is defeated the room restarts after a pause', () => {
  const game = fakeGame();
  const play = new PlayScene(game, 0);
  const firstRoom = play.room;
  play.room.player.hurt(99, 0, 0);
  play.update(STEP, NONE);
  assert.ok(play.deathTimer > 0);
  run(Math.ceil(DEATH_PAUSE / STEP) + 1, () => play.update(STEP, NONE));
  assert.notEqual(play.room, firstRoom);
  assert.equal(play.room.player.health, PLAYER.maxHealth);
  assert.equal(play.room.attempt, 2);
});

test('victory waits briefly, then Space starts a new game', () => {
  const game = fakeGame();
  const v = new VictoryScene(game);
  v.update(STEP, press('attack'));
  assert.deepEqual(game.calls, []);
  run(60, () => v.update(STEP, NONE));
  v.update(STEP, press('attack'));
  assert.deepEqual(game.calls, [['start', 0]]);
});

/** Records the strings a scene draws. */
function textsOf(scene) {
  const texts = [];
  scene.render({ rect() {}, sprite() {}, text: (s) => texts.push(s) });
  return texts;
}

test('title shows keyboard hints until the screen is touched', () => {
  const game = fakeGame({ saved: { roomIndex: 1 } });
  const keys = textsOf(new TitleScene(game));
  assert.ok(keys.includes('Press Space to continue (room 2)'));
  assert.ok(keys.includes('Press N for a new game'));
  assert.ok(keys.includes('Arrows/WASD move · Space attack · Q switch · E talk'));
  game.touch = true;
  const touch = textsOf(new TitleScene(game));
  assert.ok(touch.includes('Tap Attack to continue (room 2)'));
  assert.ok(touch.includes('Tap Talk for a new game'));
  assert.ok(touch.includes('D-pad move · Attack · Swap · Talk'));
  assert.ok(textsOf(new TitleScene(Object.assign(fakeGame(), { touch: true }))).includes('Tap Attack to start'));
});

test('title on touch: Talk starts a new game when there is a save to continue', () => {
  const game = Object.assign(fakeGame({ saved: { roomIndex: 1 } }), { touch: true });
  new TitleScene(game).update(STEP, press('interact'));
  assert.deepEqual(game.calls, [['clear'], ['start', 0]]);
  const fresh = Object.assign(fakeGame(), { touch: true });
  new TitleScene(fresh).update(STEP, press('interact'));
  assert.deepEqual(fresh.calls, [['start', 0]]);
});

test('title with a keyboard: E still continues from the save', () => {
  const game = fakeGame({ saved: { roomIndex: 1 } });
  new TitleScene(game).update(STEP, press('interact'));
  assert.deepEqual(game.calls, [['start', 1]]);
});

test('victory hint follows the input in use', () => {
  const game = fakeGame();
  assert.ok(textsOf(new VictoryScene(game)).includes('Press Space to play again'));
  game.touch = true;
  assert.ok(textsOf(new VictoryScene(game)).includes('Tap Attack to play again'));
});

test('the play scene camera follows Lucy on big maps', () => {
  const game = fakeGame({ rooms: [testRoomDef({ map: bigMap(40, 30) })] });
  const play = new PlayScene(game, 0);
  assert.deepEqual(play.camera(), { x: 0, y: 0 });
  const p = play.room.player;
  p.x = 320 - p.w / 2;
  p.y = 240 - p.h / 2;
  assert.deepEqual(play.camera(), { x: 192, y: 152 });
});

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

test('after a defeat the room restarts from the entry loadout, not the default or what was picked up', () => {
  const game = fakeGame();
  game.loadout = { weapons: ['dagger', 'sword'], weapon: 'sword' };
  const play = new PlayScene(game, 0);
  play.room.player.addWeapon('bow');
  play.room.player.hurt(99, 0, 0);
  play.update(STEP, NONE);
  run(Math.ceil(DEATH_PAUSE / STEP) + 1, () => play.update(STEP, NONE));
  assert.deepEqual(play.room.player.weapons, ['dagger', 'sword']);
  assert.equal(play.room.player.weapon, 'sword');
});

test('opening the exit while a boss flees still shows his line before the next room', () => {
  const game = fakeGame({
    rooms: [testRoomDef({ map: bigMap(20, 12), entities: [{ type: 'maugrim', x: 10, y: 5 }], hooks: { onBossDefeated: (r) => r.say('Lucy', ['He ran!']) } }), testRoomDef({ id: 'b' })],
  });
  const play = new PlayScene(game, 0);
  const pushed = [];
  play.stack = { push: (s) => pushed.push(s) };
  const boss = play.room.enemies[0];
  const p = play.room.player;
  p.facing = 'right';
  p.x = boss.x - p.w - 2;
  p.y = boss.y + 4;
  boss.health = 1;
  play.update(STEP, press('attack'));
  assert.equal(boss.defeated, true);
  assert.equal(game.calls.length, 0);
  // The door opens while he is still running off.
  play.room.exitOpen = true;
  play.room.exitTimer = 0.1;
  run(Math.ceil(BOSSES.maugrim.fleeTime / STEP) + 5, () => {
    if (!game.calls.length) play.update(STEP, NONE);
    if (game.calls.length) assert.equal(pushed.length, 1, 'line shown before the room changed');
  });
  assert.equal(pushed.length, 1);
  assert.ok(pushed[0] instanceof DialogueScene);
  assert.deepEqual(game.calls, [['start', 1]]);
});
