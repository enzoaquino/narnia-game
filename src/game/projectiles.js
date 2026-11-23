import { WEAPONS } from '../config.js';
import { boxHitsSolid } from '../engine/collision.js';
import { DIRS } from './direction.js';

/** An arrow from Lucy's bow: flies straight until it hits a wall, the map edge or an enemy. */
export class Arrow {
  constructor(facing, cx, cy) {
    const bow = WEAPONS.bow;
    const across = facing === 'left' || facing === 'right';
    this.facing = facing;
    this.w = across ? bow.arrowLength : bow.arrowThickness;
    this.h = across ? bow.arrowThickness : bow.arrowLength;
    this.x = cx - this.w / 2;
    this.y = cy - this.h / 2;
    this.vx = DIRS[facing].x * bow.arrowSpeed;
    this.vy = DIRS[facing].y * bow.arrowSpeed;
    this.damage = bow.damage;
    this.done = false;
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  /** Moves less than a tile per step at any sane speed, so it can't skip through a wall. */
  update(dt, isSolidAt) {
    if (this.done) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (boxHitsSolid(this, isSolidAt)) this.done = true; // walls, NPC tiles and outside the map
  }

  spriteName() {
    return `arrow_${this.facing}`;
  }
}
