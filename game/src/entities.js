// The things that live in the cavern: ember-orbs to collect, flare-orbs worth
// more, hearts and shields, and the three hazards — falling ash-stones, weaving
// cinder-bats and darting spark-serpents — plus the particles and floating
// score popups that make every event visible. Each factory takes the world's
// random source so a fixed seed replays the same cavern.
import { VIEW, COLORS } from './config.js';
import { int, range } from './random.js';

export const KIND_ORB = 'orb';
export const KIND_FLARE = 'flare';
export const KIND_HEART = 'heart';
export const KIND_SHIELD = 'shield';
export const KIND_STONE = 'stone';
export const KIND_BAT = 'bat';
export const KIND_SERPENT = 'serpent';

let nextId = 1;

function base(kind, x, y) {
  return { id: nextId, kind, x, y, vx: 0, vy: 0, r: 10, t: 0, life: Infinity, hitFlash: 0 };
}

export function spawnOrb(rand, wave) {
  const orb = base(KIND_ORB, range(rand, 40, VIEW.width - 40), -20);
  orb.r = 11;
  orb.vy = range(rand, 55, 85) + wave * 4;
  orb.vx = range(rand, -18, 18);
  orb.phase = rand() * Math.PI * 2;
  orb.life = 14;
  return orb;
}

export function spawnFlare(rand) {
  const flare = base(KIND_FLARE, range(rand, 60, VIEW.width - 60), range(rand, 90, 320));
  flare.r = 15;
  flare.vy = range(rand, -8, 8);
  flare.vx = range(rand, -14, 14);
  flare.phase = rand() * Math.PI * 2;
  flare.life = 6;
  return flare;
}

export function spawnHeart(rand) {
  const heart = base(KIND_HEART, range(rand, 60, VIEW.width - 60), -20);
  heart.r = 13;
  heart.vy = 70;
  heart.phase = rand() * Math.PI * 2;
  heart.life = 12;
  return heart;
}

export function spawnShield(rand) {
  const shield = base(KIND_SHIELD, range(rand, 60, VIEW.width - 60), -20);
  shield.r = 13;
  shield.vy = 70;
  shield.phase = rand() * Math.PI * 2;
  shield.life = 12;
  return shield;
}

export function spawnStone(rand, wave, speed) {
  const stone = base(KIND_STONE, range(rand, 30, VIEW.width - 30), -30);
  stone.r = int(rand, 14, 26);
  stone.vy = speed * range(rand, 0.85, 1.25);
  stone.vx = range(rand, -30, 30);
  stone.spin = range(rand, -1.6, 1.6);
  stone.angle = rand() * Math.PI * 2;
  stone.sides = int(rand, 5, 7);
  stone.life = 12;
  return stone;
}

export function spawnBat(rand, wave, speed) {
  const fromLeft = rand() < 0.5;
  const bat = base(KIND_BAT, fromLeft ? -30 : VIEW.width + 30, range(rand, 70, VIEW.height - 140));
  bat.r = 17;
  bat.vx = (fromLeft ? 1 : -1) * speed * range(rand, 0.9, 1.2);
  bat.baseY = bat.y;
  bat.amp = range(rand, 30, 80);
  bat.freq = range(rand, 1.4, 2.4);
  bat.phase = rand() * Math.PI * 2;
  bat.chase = wave >= 3 ? range(rand, 0.15, 0.35) : 0;
  bat.life = 16;
  return bat;
}

export function spawnSerpent(rand, wave, speed) {
  const fromLeft = rand() < 0.5;
  const serpent = base(KIND_SERPENT, fromLeft ? -40 : VIEW.width + 40, range(rand, 90, VIEW.height - 120));
  serpent.r = 14;
  serpent.vx = (fromLeft ? 1 : -1) * speed * range(rand, 0.95, 1.15);
  serpent.baseY = serpent.y;
  serpent.amp = range(rand, 60, 120);
  serpent.freq = range(rand, 2.2, 3.2);
  serpent.phase = rand() * Math.PI * 2;
  serpent.segments = 5;
  serpent.life = 14;
  return serpent;
}

/** A burst of glowing motes at (x, y) in `color`. */
export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      r: 2 + Math.random() * 3.5,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color,
    });
  }
}

/** A short-lived floating label, such as "+30" or "CLOSE!". */
export function popup(popups, x, y, text, color, big) {
  popups.push({ x, y, text, color, big: Boolean(big), life: 1, maxLife: 1 });
}

export { COLORS };
