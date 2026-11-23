// Every tunable number lives here.
// Units: pixels, seconds, and half-hearts for health.

export const GAME_TITLE = 'Through the Wardrobe';
export const GAME_SUBTITLE = 'A Narnia Adventure';

export const TILE = 16;
export const HUD_HEIGHT = 16;
export const SCREEN_COLS = 16; // one screen of map; also the smallest map
export const SCREEN_ROWS = 11;
export const MAP_MAX = { cols: 64, rows: 44 }; // biggest map a room may use
export const VIEW_WIDTH = TILE * SCREEN_COLS; // 256
export const PLAY_HEIGHT = TILE * SCREEN_ROWS; // 176: the scrolling play area below the HUD
export const VIEW_HEIGHT = PLAY_HEIGHT + HUD_HEIGHT; // 192
export const MIN_SCALE = 2;

export const STEP = 1 / 60; // fixed update timestep
export const MAX_FRAME = 0.25; // longest frame we simulate (e.g. after a tab switch)

export const PLAYER = {
  box: { w: 12, h: 12 },
  spriteOffset: { x: 2, y: 4 }, // sprite is drawn at (x - ox, y - oy)
  speed: 64,
  maxHealth: 6,
  invulnTime: 1.0,
  knockbackSpeed: 160,
  knockbackTime: 0.15,
  walkFrameTime: 0.15,
  cornerNudge: 6,
};

export const WOLF = {
  box: { w: 12, h: 12 },
  spriteOffset: { x: 2, y: 4 },
  wanderSpeed: 28,
  chaseSpeed: 44,
  chaseRadius: 56,
  wanderMinTime: 0.6,
  wanderMaxTime: 1.6,
  health: 2,
  damage: 1,
  hurtTime: 0.3, // must be longer than every melee attackTime so one swing = one hit
  knockbackSpeed: 150,
  knockbackTime: 0.15,
  heartDropChance: 0.35,
  walkFrameTime: 0.2,
};

export const NPC = { talkDistance: 22, noticeDistance: 48 };
export const PICKUP_SIZE = 8;
export const HEART_HEAL = 2;
export const DOOR_OPEN_TIME = 0.5;
export const DEATH_PAUSE = 1.0;

export const DIALOGUE = {
  charsPerSecond: 40,
  maxCharsPerLine: 44,
  linesPerPage: 3,
};

export const TOUCH = {
  deadZone: 0.25, // fraction of the D-pad radius where a finger presses nothing
};

// Weapons, in the order Lucy cycles through them.
export const WEAPON_ORDER = ['dagger', 'sword', 'bow'];
export const STARTING_WEAPON = 'dagger';
export const WEAPONS = {
  dagger: { kind: 'melee', damage: 1, attackTime: 0.18, cooldown: 0.1, reach: 9, width: 6 },
  sword: { kind: 'melee', damage: 2, attackTime: 0.25, cooldown: 0.15, reach: 12, width: 8 },
  bow: {
    kind: 'ranged', damage: 1, attackTime: 0.2, cooldown: 0.45,
    arrowSpeed: 160, arrowLength: 8, arrowThickness: 3,
    arrowStart: 8, // px from Lucy's centre to where the arrow appears
  },
};

// Bosses: one entry per boss, used by src/game/boss.js. The 32x32 sprite covers a 2x2-tile footprint.
export const BOSSES = {
  maugrim: {
    name: 'Maugrim',
    sprite: 'maugrim',
    footprint: { cols: 2, rows: 2 },
    box: { w: 28, h: 24 }, // centred, feet on the bottom of the footprint
    spriteOffset: { x: 2, y: 8 },
    health: 12,
    damage: 2, // one full heart
    hurtTime: 0.35,
    wakeRadius: 96,
    stalkSpeed: 30,
    stalkMinTime: 1.5,
    stalkMaxTime: 2.5,
    windupTime: 0.7,
    windupTimePhase2: 0.45,
    chargeSpeed: 140,
    chargeSpeedPhase2: 180,
    chargeMaxTime: 1.2,
    stunTime: 1.0,
    recoverTime: 0.4,
    fleeSpeed: 90,
    fleeTime: 0.8,
    starsX: { left: 2, right: 22, up: 12, down: 12 }, // where the dizzy stars sit over the head, by facing
    shake: 1, // px the wind-up wobbles left and right
    walkFrameTime: 0.2,
  },
};
export const BOSS_BAR = { height: 12, barX: 70, barWidth: 176, barHeight: 4 }; // strip under the HUD
