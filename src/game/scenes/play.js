import { HUD_HEIGHT, DEATH_PAUSE, VIEW_WIDTH, VIEW_HEIGHT, PLAY_HEIGHT } from '../../config.js';
import { cleanLoadout } from '../loadout.js';
import { Room } from '../room.js';
import { cameraFor } from '../camera.js';
import { DialogueScene } from '../dialogue.js';
import { drawRoom } from '../roomview.js';
import { drawHud } from '../hud.js';

export class PlayScene {
  constructor(game, index) {
    this.game = game;
    this.index = index;
    this.attempt = 1;
    this.deathTimer = 0;
    this.entryLoadout = cleanLoadout(game.loadout); // what Lucy brought in; a retry starts from this
    this.room = this.buildRoom();
    game.save.save({ roomIndex: index, ...this.entryLoadout });
  }

  buildRoom() {
    return new Room(this.game.rooms[this.index], {
      rng: this.game.rng,
      attempt: this.attempt,
      loadout: this.entryLoadout,
    });
  }

  update(dt, input) {
    if (this.deathTimer > 0) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) {
        this.attempt += 1;
        this.room = this.buildRoom();
      }
      return;
    }

    this.room.update(dt, input);
    this.game.canSwitchWeapon = this.room.player.weapons.length > 1;

    // Lucy's line waits until a beaten boss has run off, so the player sees him go.
    // Once the room is done the wait is over: queued dialogue always shows before moving on.
    const wait = this.room.enemyFleeing() && !this.room.completed;
    const talk = wait ? null : this.room.takeDialogue();
    if (talk) {
      this.stack.push(new DialogueScene(talk.speaker, talk.lines, talk.onDone));
      return;
    }
    if (this.room.failed) {
      this.deathTimer = DEATH_PAUSE;
      return;
    }
    if (this.room.completed) {
      this.game.loadout = this.room.player.loadout;
      const next = this.index + 1;
      if (next < this.game.rooms.length) this.game.start(next);
      else this.game.win();
    }
  }

  /** The view's top-left corner in the world, following Lucy. */
  camera() {
    const c = this.room.player.center();
    return cameraFor(c.x, c.y, this.room.width, this.room.height, VIEW_WIDTH, PLAY_HEIGHT);
  }

  render(r) {
    r.clear('#000000');
    const camera = this.camera();
    r.withClip(0, HUD_HEIGHT, VIEW_WIDTH, PLAY_HEIGHT, () => {
      r.withOffset(0, HUD_HEIGHT, () => drawRoom(r, this.room, camera));
    });
    drawHud(r, this.room);
    if (this.deathTimer > 0) {
      r.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT, 'rgba(120, 0, 20, 0.45)');
      r.text('Ouch! Try again...', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 4, { align: 'center', bold: true });
    }
  }
}
