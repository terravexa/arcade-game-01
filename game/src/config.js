// EMBERWISP — tuning constants. One place holds every number that shapes how
// the game feels, so a balance pass touches this file and nothing else.
export const VIEW = { width: 1280, height: 720 };

export const STEP = 1 / 60;

export const BEST_KEY = 'emberwisp.best.v1';

export const PLAYER = {
  radius: 16,
  accel: 2800,
  maxSpeed: 430,
  drag: 0.88,
  dashSpeed: 980,
  dashTime: 0.22,
  dashCooldown: 1.3,
  invulnAfterHit: 1.6,
  trailEvery: 0.016,
};

export const LIVES_START = 3;
export const LIVES_MAX = 5;

export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 5;

export const ORB_SCORE = 10;
export const FLARE_SCORE = 50;
export const NEAR_MISS_SCORE = 25;
export const WAVE_CLEAR_BONUS = 100;

export const WAVES = {
  // How many ember-orbs finish a wave, and how crowded each wave gets.
  quota: (wave) => 8 + wave * 2,
  stoneEvery: (wave) => Math.max(0.55, 1.5 - wave * 0.09),
  batEvery: (wave) => Math.max(1.4, 3.4 - wave * 0.22),
  serpentFromWave: 4,
  serpentEvery: (wave) => Math.max(2.2, 5.0 - wave * 0.25),
  stoneSpeed: (wave) => 150 + wave * 22,
  batSpeed: (wave) => 120 + wave * 16,
  serpentSpeed: (wave) => 170 + wave * 18,
  flareEvery: 14,
  heartEvery: 45,
  shieldEvery: 38,
};

export const SPAWN = {
  orbEvery: 0.9,
  orbMax: 14,
  stoneMax: 26,
  batMax: 10,
  serpentMax: 5,
};

export const GUST = {
  every: 18,
  duration: 2.2,
  strength: 170,
};

export const COLORS = {
  bgTop: '#0d1026',
  bgBottom: '#1a1430',
  cave: '#12162e',
  caveFar: '#0a0d20',
  text: '#f5f1e6',
  dim: '#b9b3d6',
  gold: '#ffd75e',
  goldDeep: '#ff9d3c',
  flare: '#ff6ec7',
  heart: '#ff5a6e',
  shield: '#6fd3ff',
  stone: '#7d82a8',
  stoneDark: '#565a7d',
  bat: '#9b7bff',
  serpent: '#ff5a5a',
  wisp: '#ffcf5c',
  wispCore: '#fff3c4',
};
