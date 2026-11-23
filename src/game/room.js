import { TILE, DOOR_OPEN_TIME, WOLF, WEAPONS } from '../config.js';
import { overlaps } from '../engine/collision.js';
import { DIRS } from './direction.js';
import { parseRoomDef } from './roomdef.js';
import { Player } from './player.js';
import { Wolf } from './enemies.js';
import { Npc } from './npc.js';
import { Pickup } from './items.js';
import { Arrow } from './projectiles.js';

/** A live room built from a room definition. Hooks receive this object. */
export class Room {
  constructor(def, { rng = Math.random, attempt = 1, loadout } = {}) {
    const grid = parseRoomDef(def); // throws RoomError when the definition is broken
    this.def = def;
    this.rng = rng;
    this.attempt = attempt;
    this.tiles = grid.tiles;
    this.solid = grid.solid;
    this.entrance = grid.entrance;
    this.exit = grid.exit;
    this.rows = this.tiles.length;
    this.cols = this.tiles[0].length;
    this.width = this.cols * TILE;
    this.height = this.rows * TILE;
    this.player = Player.atTile(grid.spawn.col, grid.spawn.row, grid.spawn.facing, loadout);
    this.enemies = [];
    this.npcs = [];
    this.pickups = [];
    this.arrows = [];
    this.dialogueQueue = [];
    this.hadEnemies = false;
    this.clearedFired = false;
    this.exitOpen = false;
    this.exitTimer = 0;
    this.completed = false;
    this.isSolidAt = this.isSolidAt.bind(this);
    for (const e of def.entities ?? []) this.spawn(e);
    def.hooks?.onEnter?.(this);
  }

  get name() {
    return this.def.name;
  }

  get failed() {
    return this.player.dead;
  }

  // ----- hook API -----

  spawn(e) {
    switch (e.type) {
      case 'wolf':
        this.enemies.push(Wolf.atTile(e.x, e.y, this.rng));
        this.hadEnemies = true;
        this.clearedFired = false;
        break;
      case 'npc':
        this.npcs.push(new Npc(e));
        break;
      case 'key':
      case 'heart':
      case 'sword':
      case 'bow':
        this.pickups.push(Pickup.atTile(e.type, e.x, e.y));
        break;
      default:
        throw new Error(`unknown entity type "${e.type}"`);
    }
  }

  npc(id) {
    const found = this.npcs.find((n) => n.id === id);
    if (!found) throw new Error(`no NPC with id "${id}" in room "${this.name}"`);
    return found;
  }

  giveKey() {
    this.player.hasKey = true;
  }

  giveWeapon(kind) {
    this.player.addWeapon(kind);
  }

  enemiesRemaining() {
    return this.enemies.filter((e) => !e.dead).length;
  }

  say(speaker, lines, onDone) {
    this.dialogueQueue.push({ speaker, lines: [...lines], onDone });
  }

  // ----- engine API -----

  takeDialogue() {
    return this.dialogueQueue.shift() ?? null;
  }

  isSolidAt(col, row) {
    if (row < 0 || row >= this.solid.length || col < 0 || col >= this.solid[0].length) return true;
    if (this.solid[row][col]) return true;
    return this.npcs.some((n) => n.col === col && n.row === row);
  }

  update(dt, input) {
    if (this.completed || this.failed) return;
    if (this.exitOpen) {
      this.exitTimer -= dt;
      if (this.exitTimer <= 0) this.completed = true;
      return;
    }

    const p = this.player;
    p.update(dt, input, this.isSolidAt);

    for (const n of this.npcs) n.notice(p);
    if (input.wasPressed('interact')) {
      const n = this.npcs.find((npc) => npc.canTalkTo(p));
      if (n) this.say(n.name, n.dialogue, () => n.finishTalking());
    }

    for (const e of this.enemies) e.update(dt, p, this.isSolidAt);

    const shot = p.takeShot();
    if (shot) {
      const d = DIRS[shot.facing];
      const start = WEAPONS.bow.arrowStart;
      this.arrows.push(new Arrow(shot.facing, shot.x + d.x * start, shot.y + d.y * start));
    }
    for (const a of this.arrows) {
      a.update(dt, this.isSolidAt);
      if (a.done) continue;
      const target = this.enemies.find((e) => !e.dead && overlaps(a, e));
      if (target) {
        a.done = true; // one arrow, one hit (even if the enemy is still flashing)
        const c = a.center();
        this.hitEnemy(target, a.damage, c.x, c.y);
      }
    }
    this.arrows = this.arrows.filter((a) => !a.done);

    const hit = p.attackBox();
    if (hit) {
      const { x, y } = p.center();
      const damage = WEAPONS[p.weapon].damage;
      for (const e of this.enemies) {
        if (!e.dead && overlaps(hit, e)) this.hitEnemy(e, damage, x, y);
      }
    }

    for (const e of this.enemies) {
      if (!e.dead && overlaps(e, p)) {
        const c = e.center();
        p.hurt(e.damage, c.x, c.y);
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    for (const item of this.pickups) {
      if (overlaps(item, p)) item.applyTo(p);
    }
    this.pickups = this.pickups.filter((i) => !i.taken);

    if (this.hadEnemies && !this.clearedFired && this.enemies.length === 0) {
      this.clearedFired = true;
      this.def.hooks?.onEnemiesCleared?.(this);
    }

    if (p.hasKey && this.touchingExit()) {
      p.hasKey = false;
      this.exitOpen = true;
      this.exitTimer = DOOR_OPEN_TIME;
      this.tiles[this.exit.row][this.exit.col] = 'door_open';
    }
  }

  /** Damage an enemy; returns true if the hit landed. Handles what a defeat leaves behind. */
  hitEnemy(enemy, damage, fromX, fromY) {
    const landed = enemy.hurt(damage, fromX, fromY);
    if (landed && enemy.dead) this.dropLoot(enemy);
    return landed;
  }

  dropLoot(enemy) {
    if (this.rng() < WOLF.heartDropChance) {
      const c = enemy.center();
      this.pickups.push(Pickup.centeredOn('heart', c.x, c.y));
    }
  }

  touchingExit() {
    // The exit tile grown by 1px, so standing flush against it counts.
    const zone = { x: this.exit.col * TILE - 1, y: this.exit.row * TILE - 1, w: TILE + 2, h: TILE + 2 };
    return overlaps(this.player, zone);
  }
}
