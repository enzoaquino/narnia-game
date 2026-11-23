import { defaultLoadout, cleanLoadout } from '../loadout.js';
import { GAME_TITLE, GAME_SUBTITLE, VIEW_WIDTH, VIEW_HEIGHT, TILE } from '../../config.js';

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.time = 0;
    const saved = game.save.load();
    this.saved = saved;
    game.canSwitchWeapon = false;
    this.resumeIndex = saved && saved.roomIndex < game.rooms.length ? saved.roomIndex : 0;
  }

  update(dt, input) {
    this.time += dt;
    // On touch there is no N key, so Talk starts over when there's a save to continue.
    const touchNewGame = this.game.touch && this.resumeIndex > 0 && input.wasPressed('interact');
    if (input.wasPressed('newGame') || touchNewGame) {
      this.game.save.clear();
      this.game.loadout = defaultLoadout();
      this.game.start(0);
    } else if (input.wasPressed('attack') || input.wasPressed('interact')) {
      this.game.loadout = this.resumeIndex > 0 ? cleanLoadout(this.saved) : defaultLoadout();
      this.game.start(this.resumeIndex);
    }
  }

  render(r) {
    drawSnowField(r);
    r.rect(16, 28, VIEW_WIDTH - 32, 58, 'rgba(16, 20, 31, 0.85)');
    r.text(GAME_TITLE, VIEW_WIDTH / 2, 38, { align: 'center', size: 16, bold: true, color: '#ffe27a' });
    r.text(GAME_SUBTITLE, VIEW_WIDTH / 2, 62, { align: 'center', color: '#e8f0f8' });
    r.sprite('lamppost', VIEW_WIDTH / 2 - 8, 96);
    const dark = '#10141f';
    if (Math.floor(this.time * 2) % 2 === 0) {
      const go = this.game.touch ? 'Tap Attack' : 'Press Space';
      const label = this.resumeIndex > 0 ? `${go} to continue (room ${this.resumeIndex + 1})` : `${go} to start`;
      r.text(label, VIEW_WIDTH / 2, 124, { align: 'center', bold: true, color: dark });
    }
    if (this.resumeIndex > 0) {
      r.text(this.game.touch ? 'Tap Talk for a new game' : 'Press N for a new game', VIEW_WIDTH / 2, 138, { align: 'center', color: dark });
    }
    const hints = this.game.touch ? 'D-pad move · Attack · Swap · Talk' : 'Arrows/WASD move · Space attack · Q switch · E talk';
    r.text(hints, VIEW_WIDTH / 2, 172, { align: 'center', color: dark });
  }
}

export function drawSnowField(r) {
  for (let y = 0; y < VIEW_HEIGHT; y += TILE) {
    for (let x = 0; x < VIEW_WIDTH; x += TILE) r.sprite('snow', x, y);
  }
}
