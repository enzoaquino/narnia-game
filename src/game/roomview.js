import { TILE, PLAYER, WOLF, VIEW_WIDTH, PLAY_HEIGHT } from '../config.js';
import { overlaps } from '../engine/collision.js';

/**
 * Draw the part of the room inside the view: tiles, then everything that moves,
 * back to front by the bottom of each box. `camera` is the view's top-left in world pixels.
 */
export function drawRoom(r, room, camera = { x: 0, y: 0 }) {
  const c0 = Math.max(0, Math.floor(camera.x / TILE));
  const c1 = Math.min(room.cols - 1, Math.floor((camera.x + VIEW_WIDTH - 1) / TILE));
  const r0 = Math.max(0, Math.floor(camera.y / TILE));
  const r1 = Math.min(room.rows - 1, Math.floor((camera.y + PLAY_HEIGHT - 1) / TILE));
  // Sprites can stick out of their boxes, so keep things up to a tile outside the view.
  const view = { x: camera.x - TILE, y: camera.y - TILE, w: VIEW_WIDTH + 2 * TILE, h: PLAY_HEIGHT + 2 * TILE };
  const inView = (box) => overlaps(box, view);

  // 0 - x rather than -x: -0 would fail deep-equal checks on offsets.
  r.withOffset(0 - camera.x, 0 - camera.y, () => {
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const tile = room.tiles[row][col];
        r.sprite('snow', col * TILE, row * TILE);
        if (tile !== 'snow') r.sprite(tile, col * TILE, row * TILE);
      }
    }

    const drawables = [
      ...room.pickups.filter(inView).map((i) => ({ bottom: i.y + i.h, draw: () => r.sprite(i.spriteName(), i.x, i.y) })),
      ...room.npcs.filter(inView).map((n) => ({ bottom: n.y + n.h, draw: () => r.sprite(n.spriteName(), n.x, n.y) })),
      ...room.enemies.filter(inView).map((e) => ({ bottom: e.y + e.h, draw: () => drawWolf(r, e) })),
      ...room.arrows.filter(inView).map((a) => ({ bottom: a.y + a.h, draw: () => r.sprite(a.spriteName(), a.x, a.y) })),
      { bottom: room.player.y + room.player.h, draw: () => drawPlayer(r, room.player) },
    ];
    drawables.sort((a, b) => a.bottom - b.bottom).forEach((d) => d.draw());
  });
}

function drawWolf(r, wolf) {
  const alpha = wolf.hurtTimer > 0 ? 0.5 : 1;
  r.sprite(wolf.spriteName(), wolf.x - WOLF.spriteOffset.x, wolf.y - WOLF.spriteOffset.y, alpha);
}

function drawPlayer(r, p) {
  if (p.invuln > 0 && Math.floor(p.invuln * 10) % 2 === 1) return; // flicker while invulnerable
  const held = heldWeaponSprite(p);
  if (held && p.facing === 'up') r.sprite(held.name, held.x, held.y); // behind Lucy
  r.sprite(p.spriteName(), p.x - PLAYER.spriteOffset.x, p.y - PLAYER.spriteOffset.y);
  if (held && p.facing !== 'up') r.sprite(held.name, held.x, held.y);
}

/** What Lucy holds out while attacking: the blade on its hitbox, or the bow just in front of her. */
export function heldWeaponSprite(p) {
  if (!p.attacking) return null;
  const box = p.attackBox();
  if (box) return { name: `${p.weapon}_${p.facing}`, x: box.x, y: box.y };
  const { x: cx, y: cy } = p.center();
  switch (p.facing) {
    case 'up':
      return { name: 'bow_up', x: cx - 6, y: p.y - 4 };
    case 'down':
      return { name: 'bow_down', x: cx - 6, y: p.y + p.h - 2 };
    case 'left':
      return { name: 'bow_left', x: p.x - 4, y: cy - 6 };
    default:
      return { name: 'bow_right', x: p.x + p.w - 2, y: cy - 6 };
  }
}
