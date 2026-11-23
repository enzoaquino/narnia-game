import { TILE, BOSSES } from '../config.js';
import { moveAndSlide } from '../engine/collision.js';
import { DIRS, facingFromVector } from './direction.js';

const STARS_SIZE = 8; // the dizzy-stars sprite is 8x8

/**
 * A big enemy with a health bar and a charge pattern. Each boss is a BOSSES entry plus sprites.
 * idle → (Lucy near) stalk → windup → charge → stunned (hit a wall) or recover → stalk …
 * At half health the wind-up gets shorter and the charge faster. Beaten: runs off, fading.
 */
export class Boss {
  constructor(kind, x, y, rng = Math.random) {
    this.cfg = BOSSES[kind];
    this.kind = kind;
    this.name = this.cfg.name;
    this.boss = true;
    this.x = x;
    this.y = y;
    this.w = this.cfg.box.w;
    this.h = this.cfg.box.h;
    this.rng = rng;
    this.maxHealth = this.cfg.health;
    this.health = this.cfg.health;
    this.damage = this.cfg.damage;
    this.state = 'idle';
    this.timer = 0;
    this.facing = 'down';
    this.chargeDir = 'down';
    this.hurtTimer = 0;
    this.dead = false;
    this.moving = false;
    this.animTime = 0;
  }

  static atTile(kind, col, row, rng) {
    const { footprint, box } = BOSSES[kind];
    return new Boss(
      kind,
      col * TILE + (footprint.cols * TILE - box.w) / 2,
      row * TILE + footprint.rows * TILE - box.h,
      rng,
    );
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  get defeated() {
    return this.state === 'fleeing' || this.dead;
  }

  /** Awake and fighting: the health bar shows. */
  get awake() {
    return this.state !== 'idle' && !this.defeated;
  }

  get phase2() {
    return this.health <= this.maxHealth / 2;
  }

  update(dt, player, isSolidAt) {
    if (this.dead) return;
    const c = this.cfg;
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.timer -= dt;
    this.moving = false;
    const me = this.center();
    const you = player.center();
    const dx = you.x - me.x;
    const dy = you.y - me.y;
    const dist = Math.hypot(dx, dy);

    switch (this.state) {
      case 'idle':
        if (dist <= c.wakeRadius) this.startStalk();
        break;
      case 'stalk':
        if (dist > 0) {
          this.facing = facingFromVector(dx, dy);
          this.walk((dx / dist) * c.stalkSpeed * dt, (dy / dist) * c.stalkSpeed * dt, dt, isSolidAt);
        }
        if (this.timer <= 0) {
          this.state = 'windup';
          this.chargeDir = facingFromVector(dx, dy);
          this.facing = this.chargeDir;
          this.timer = this.phase2 ? c.windupTimePhase2 : c.windupTime;
        }
        break;
      case 'windup':
        if (this.timer <= 0) {
          this.state = 'charge';
          this.timer = c.chargeMaxTime;
        }
        break;
      case 'charge': {
        const d = DIRS[this.chargeDir];
        const step = (this.phase2 ? c.chargeSpeedPhase2 : c.chargeSpeed) * dt;
        const [x0, y0] = [this.x, this.y];
        this.walk(d.x * step, d.y * step, dt, isSolidAt);
        const moved = Math.abs(this.x - x0) + Math.abs(this.y - y0);
        if (moved < step - 1e-6) {
          this.state = 'stunned';
          this.timer = c.stunTime;
        } else if (this.timer <= 0) {
          this.state = 'recover';
          this.timer = c.recoverTime;
        }
        break;
      }
      case 'stunned':
      case 'recover':
        if (this.timer <= 0) this.startStalk();
        break;
      case 'fleeing': {
        const len = dist || 1;
        this.facing = facingFromVector(-dx, -dy);
        this.x -= (dx / len) * c.fleeSpeed * dt; // straight through trees: he is only running away
        this.y -= (dy / len) * c.fleeSpeed * dt;
        this.moving = true;
        this.animTime += dt;
        if (this.timer <= 0) this.dead = true;
        break;
      }
    }
  }

  startStalk() {
    const c = this.cfg;
    this.state = 'stalk';
    this.timer = c.stalkMinTime + this.rng() * (c.stalkMaxTime - c.stalkMinTime);
  }

  walk(dx, dy, dt, isSolidAt) {
    const p = moveAndSlide(this, dx, dy, isSolidAt, 0);
    this.x = p.x;
    this.y = p.y;
    this.moving = true;
    this.animTime += dt;
  }

  /** Returns true if the hit landed. Bosses don't get knocked back; any hit wakes them. */
  hurt(amount) {
    if (this.defeated || this.hurtTimer > 0) return false;
    if (this.state === 'idle') this.startStalk();
    this.health = Math.max(0, this.health - amount);
    this.hurtTimer = this.cfg.hurtTime;
    if (this.health === 0) {
      this.state = 'fleeing';
      this.timer = this.cfg.fleeTime;
    }
    return true;
  }

  sprites() {
    const c = this.cfg;
    const frame = this.moving ? Math.floor(this.animTime / c.walkFrameTime) % 2 : 0;
    const shake = this.state === 'windup' ? (Math.floor(this.timer * 30) % 2 ? c.shake : -c.shake) : 0;
    let alpha = this.hurtTimer > 0 ? 0.5 : 1;
    if (this.state === 'fleeing') alpha = Math.max(0, this.timer / c.fleeTime);
    const x = this.x - c.spriteOffset.x + shake;
    const y = this.y - c.spriteOffset.y;
    const list = [{ name: `${c.sprite}_${this.facing}_${frame}`, x, y, alpha }];
    if (this.state === 'stunned') list.push({ name: 'stars', x: x + (c.starsX?.[this.facing] ?? (c.footprint.cols * TILE - STARS_SIZE) / 2), y: y - 4, alpha: 1 });
    return list;
  }
}
