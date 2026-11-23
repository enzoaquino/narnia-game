import { VIEW_WIDTH, HUD_HEIGHT, BOSS_BAR } from '../config.js';

export function heartStates(health, maxHealth) {
  const states = [];
  for (let i = 0; i < maxHealth / 2; i++) {
    const left = health - i * 2;
    states.push(left >= 2 ? 'full' : left === 1 ? 'half' : 'empty');
  }
  return states;
}

export function drawHud(r, room) {
  const p = room.player;
  r.rect(0, 0, VIEW_WIDTH, HUD_HEIGHT, '#10141f');
  heartStates(p.health, p.maxHealth).forEach((state, i) => r.sprite(`heart_${state}`, 4 + i * 10, 4));
  const hearts = p.maxHealth / 2;
  r.sprite(`icon_${p.weapon}`, 4 + hearts * 10 + 4, 4);
  r.text(room.name, VIEW_WIDTH / 2, 4, { align: 'center', color: '#e8f0f8' });
  if (p.hasKey) r.sprite('key', VIEW_WIDTH - 12, 4);
  const boss = room.activeBoss();
  if (boss) drawBossBar(r, boss);
}

/** A dark strip just under the HUD: the boss's name and a red health bar. */
function drawBossBar(r, boss) {
  const y = HUD_HEIGHT;
  const { height, barX, barWidth, barHeight } = BOSS_BAR;
  r.rect(0, y, VIEW_WIDTH, height, 'rgba(16, 20, 31, 0.85)');
  r.text(boss.name, 6, y + 2, { color: '#e8f0f8' });
  const barY = y + (height - barHeight) / 2;
  r.rect(barX, barY, barWidth, barHeight, '#3a1018');
  r.rect(barX, barY, (barWidth * boss.health) / boss.maxHealth, barHeight, '#d6324a');
}
