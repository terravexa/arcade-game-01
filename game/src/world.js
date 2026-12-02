// EMBERWISP's rules: the wisp, its lives, the waves, the scoring, and every
// collision. The world advances in fixed 1/60 s steps and knows nothing about
// the canvas or the keyboard — main.js feeds it input, render.js draws it, and
// shots.js replays it for screenshots.
import {
  VIEW, STEP, PLAYER, LIVES_START, LIVES_MAX, COMBO_WINDOW, COMBO_MAX,
  ORB_SCORE, FLARE_SCORE, NEAR_MISS_SCORE, WAVE_CLEAR_BONUS, WAVES, SPAWN, GUST,
} from './config.js';
import { createRandom, range } from './random.js';
import {
  KIND_ORB, KIND_FLARE, KIND_HEART, KIND_SHIELD, KIND_STONE, KIND_BAT, KIND_SERPENT,
  spawnOrb, spawnFlare, spawnHeart, spawnShield, spawnStone, spawnBat, spawnSerpent,
  burst, popup,
} from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'playing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_NEAR_MISS = 8;

const GROUND_Y = VIEW.height - 46;

/** A fresh world: title screen, wisp hovering mid-cavern, a few orbs drifting. */
export function createWorld(rand) {
  const state = {
    rand,
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    quota: WAVES.quota(1),
    collected: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    player: {
      x: VIEW.width / 2, y: VIEW.height / 2,
      vx: 0, vy: 0, r: PLAYER.radius,
      dashT: 0, dashCd: 0, dashDirX: 0, dashDirY: -1,
      invuln: 0, shield: false, trailT: 0, bob: 0,
    },
    orbs: [], flares: [], hearts: [], shields: [],
    stones: [], bats: [], serpents: [],
    particles: [], popups: [],
    spawn: { orb: 0.4, stone: 1.2, bat: 4, serpent: 6, flare: 8, heart: 20, shield: 16 },
    gust: { timer: GUST.every, active: 0, dir: 1 },
    shake: 0,
    flash: 0,
    banner: '',
    bannerT: 0,
    stats: { nearMiss: 0, orbs: 0, hits: 0, dashes: 0 },
    motes: [],
  };
  for (let i = 0; i < 40; i += 1) {
    state.motes.push({
      x: rand() * VIEW.width, y: rand() * VIEW.height,
      r: 1 + rand() * 2.5, speed: 6 + rand() * 14, sway: rand() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 5; i += 1) state.orbs.push(spawnOrb(rand, 1));
  return state;
}

/** Reset the world to a fresh run and start playing. */
export function startRun(state) {
  const fresh = createWorld(state.rand);
  Object.assign(state, fresh);
  state.screen = SCREEN_PLAY;
  state.banner = 'WAVE 1 — gather the embers';
  state.bannerT = 2.2;
}

/** Back to the title screen, keeping the best score. */
export function toTitle(state) {
  const best = state.best;
  const fresh = createWorld(state.rand);
  Object.assign(state, fresh);
  state.best = best;
  state.screen = SCREEN_TITLE;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function addScore(state, base, x, y, label) {
  const gained = base * state.multiplier;
  state.score += gained;
  popup(state.popups, x, y, label ?? `+${gained}`, '#ffd75e', state.multiplier >= 3);
  return gained;
}

function bumpCombo(state) {
  if (state.comboTimer > 0) state.combo = Math.min(state.combo + 1, COMBO_MAX);
  else state.combo = 1;
  state.comboTimer = COMBO_WINDOW;
  state.multiplier = state.combo;
}

function collectOrb(state, orb, audio) {
  bumpCombo(state);
  addScore(state, ORB_SCORE, orb.x, orb.y);
  state.stats.orbs += 1;
  state.collected += 1;
  burst(state.particles, orb.x, orb.y, '#ffd75e', 10, 140);
  audio.pickup(state.combo);
  if (state.collected >= state.quota) clearWave(state, audio);
}

function clearWave(state, audio) {
  const bonus = WAVE_CLEAR_BONUS * state.wave;
  state.score += bonus;
  state.wave += 1;
  state.collected = 0;
  state.quota = WAVES.quota(state.wave);
  state.banner = `WAVE ${state.wave} — ${bonus} bonus`;
  state.bannerT = 2.4;
  state.stones.length = 0;
  state.bats.length = 0;
  state.serpents.length = 0;
  audio.waveClear(state.wave);
  popup(state.popups, VIEW.width / 2, VIEW.height / 2 + 30, `WAVE BONUS +${bonus}`, '#6fd3ff', true);
  return EVENT_WAVE;
}

function hurtPlayer(state, audio, x, y) {
  const player = state.player;
  if (player.invuln > 0 || player.dashT > 0) return 0;
  if (player.shield) {
    player.shield = false;
    player.invuln = 1.2;
    state.shake = 10;
    state.flash = 0.25;
    burst(state.particles, player.x, player.y, '#6fd3ff', 16, 200);
    popup(state.popups, player.x, player.y - 30, 'SHIELD!', '#6fd3ff', true);
    audio.shieldBreak();
    return EVENT_HIT;
  }
  state.lives -= 1;
  state.stats.hits += 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.multiplier = 1;
  player.invuln = PLAYER.invulnAfterHit;
  player.vx = (player.x < x ? -1 : 1) * 320;
  player.vy = -220;
  state.shake = 14;
  state.flash = 0.4;
  burst(state.particles, player.x, player.y, '#ff5a5a', 22, 260);
  audio.hit();
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.best = Math.max(state.best, state.score);
    state.popups.length = 0;
    audio.gameOver();
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

function nearMissCheck(state, hazard, audio) {
  const player = state.player;
  if (player.dashT <= 0) return 0;
  const d = dist(player.x, player.y, hazard.x, hazard.y);
  if (d < player.r + hazard.r + 42 && !hazard.nearMissed) {
    hazard.nearMissed = true;
    state.stats.nearMiss += 1;
    addScore(state, NEAR_MISS_SCORE, player.x, player.y - 34, 'CLOSE! +25');
    burst(state.particles, player.x, player.y, '#ff9d3c', 8, 120);
    audio.nearMiss();
    return EVENT_NEAR_MISS;
  }
  return 0;
}

function updatePlayer(state, dt, input, audio) {
  const player = state.player;
  player.bob += dt;
  if (player.dashCd > 0) player.dashCd -= dt;
  if (player.invuln > 0) player.invuln -= dt;
  if (player.dashT > 0) player.dashT -= dt;

  let steer = input.steerKeys();
  if (!steer && input.steeringWithMouse()) {
    const dx = input.mouse.x - player.x;
    const dy = input.mouse.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) steer = { x: dx / d, y: dy / d };
  }

  if (input.consume('dash') && player.dashCd <= 0 && player.dashT <= 0) {
    const dir = steer ?? { x: player.dashDirX, y: player.dashDirY };
    player.dashDirX = dir.x;
    player.dashDirY = dir.y;
    player.dashT = PLAYER.dashTime;
    player.dashCd = PLAYER.dashCooldown;
    player.vx = dir.x * PLAYER.dashSpeed;
    player.vy = dir.y * PLAYER.dashSpeed;
    state.stats.dashes += 1;
    audio.dash();
  }

  if (player.dashT > 0) {
    player.vx = player.dashDirX * PLAYER.dashSpeed;
    player.vy = player.dashDirY * PLAYER.dashSpeed;
    player.trailT -= dt;
    if (player.trailT <= 0) {
      player.trailT = PLAYER.trailEvery;
      state.particles.push({
        x: player.x, y: player.y, vx: 0, vy: 0,
        r: 7 + Math.random() * 4, life: 0.35, maxLife: 0.35, color: '#ff9d3c',
      });
    }
  } else if (steer) {
    player.vx += steer.x * PLAYER.accel * dt;
    player.vy += steer.y * PLAYER.accel * dt;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
  } else {
    player.vx *= Math.pow(PLAYER.drag, dt * 60);
    player.vy *= Math.pow(PLAYER.drag, dt * 60);
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(player.r, Math.min(VIEW.width - player.r, player.x));
  player.y = Math.max(player.r + 52, Math.min(GROUND_Y - player.r, player.y));
}

function updateHazards(state, dt) {
  const { rand, wave } = state;
  const gustPush = state.gust.active > 0 ? state.gust.dir * GUST.strength : 0;

  for (const stone of state.stones) {
    stone.t += dt;
    stone.angle += stone.spin * dt;
    stone.vy += 26 * dt;
    stone.x += (stone.vx + gustPush * 0.4) * dt;
    stone.y += stone.vy * dt;
    if (stone.y - stone.r > VIEW.height) stone.life = 0;
  }
  for (const bat of state.bats) {
    bat.t += dt;
    bat.x += (bat.vx + gustPush * 0.3) * dt;
    bat.y = bat.baseY + Math.sin(bat.t * bat.freq + bat.phase) * bat.amp;
    if (bat.chase > 0) {
      const dy = state.player.y - bat.y;
      bat.baseY += Math.max(-1, Math.min(1, dy / 60)) * bat.chase * 60 * dt;
    }
    if (bat.x < -60 || bat.x > VIEW.width + 60) bat.life = 0;
  }
  for (const serpent of state.serpents) {
    serpent.t += dt;
    serpent.x += (serpent.vx + gustPush * 0.3) * dt;
    serpent.y = serpent.baseY + Math.sin(serpent.t * serpent.freq + serpent.phase) * serpent.amp;
    if (serpent.x < -80 || serpent.x > VIEW.width + 80) serpent.life = 0;
  }
  for (const orb of state.orbs) {
    orb.t += dt;
    orb.y += orb.vy * dt;
    orb.x += (orb.vx + Math.sin(orb.t * 2 + orb.phase) * 12 + gustPush * 0.5) * dt;
    if (orb.y > VIEW.height + 20) orb.life = 0;
  }
  for (const flare of state.flares) {
    flare.t += dt;
    flare.x += flare.vx * dt;
    flare.y += flare.vy * dt + Math.sin(flare.t * 3 + flare.phase) * 20 * dt;
    if (flare.x < 20 || flare.x > VIEW.width - 20) flare.vx *= -1;
    if (flare.y < 60 || flare.y > VIEW.height - 100) flare.vy *= -1;
  }
  for (const heart of state.hearts) {
    heart.t += dt;
    heart.y += heart.vy * dt;
    if (heart.y > VIEW.height + 20) heart.life = 0;
  }
  for (const shield of state.shields) {
    shield.t += dt;
    shield.y += shield.vy * dt;
    if (shield.y > VIEW.height + 20) shield.life = 0;
  }

  for (const list of [state.orbs, state.flares, state.hearts, state.shields, state.stones, state.bats, state.serpents]) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      item.life -= dt;
      if (item.life <= 0) list.splice(i, 1);
    }
  }
}

function updateSpawns(state, dt) {
  const { rand, wave } = state;
  const s = state.spawn;
  s.orb -= dt;
  if (s.orb <= 0 && state.orbs.length < SPAWN.orbMax) {
    s.orb = SPAWN.orbEvery * range(rand, 0.7, 1.3);
    state.orbs.push(spawnOrb(rand, wave));
  }
  s.stone -= dt;
  if (s.stone <= 0 && state.stones.length < SPAWN.stoneMax) {
    s.stone = WAVES.stoneEvery(wave) * range(rand, 0.75, 1.25);
    state.stones.push(spawnStone(rand, wave, WAVES.stoneSpeed(wave)));
  }
  s.bat -= dt;
  if (s.bat <= 0 && state.bats.length < SPAWN.batMax) {
    s.bat = WAVES.batEvery(wave) * range(rand, 0.8, 1.3);
    state.bats.push(spawnBat(rand, wave, WAVES.batSpeed(wave)));
  }
  if (wave >= WAVES.serpentFromWave) {
    s.serpent -= dt;
    if (s.serpent <= 0 && state.serpents.length < SPAWN.serpentMax) {
      s.serpent = WAVES.serpentEvery(wave) * range(rand, 0.8, 1.3);
      state.serpents.push(spawnSerpent(rand, wave, WAVES.serpentSpeed(wave)));
    }
  }
  s.flare -= dt;
  if (s.flare <= 0) {
    s.flare = WAVES.flareEvery * range(rand, 0.85, 1.2);
    state.flares.push(spawnFlare(rand));
  }
  s.heart -= dt;
  if (s.heart <= 0) {
    s.heart = WAVES.heartEvery * range(rand, 0.9, 1.2);
    state.hearts.push(spawnHeart(rand));
  }
  s.shield -= dt;
  if (s.shield <= 0) {
    s.shield = WAVES.shieldEvery * range(rand, 0.9, 1.2);
    state.shields.push(spawnShield(rand));
  }
}

function updateCollisions(state, audio) {
  const player = state.player;
  let events = 0;
  const pr = player.r;

  for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
    const orb = state.orbs[i];
    if (dist(player.x, player.y, orb.x, orb.y) < pr + orb.r + 6) {
      state.orbs.splice(i, 1);
      collectOrb(state, orb, audio);
    }
  }
  for (let i = state.flares.length - 1; i >= 0; i -= 1) {
    const flare = state.flares[i];
    if (dist(player.x, player.y, flare.x, flare.y) < pr + flare.r + 6) {
      state.flares.splice(i, 1);
      bumpCombo(state);
      addScore(state, FLARE_SCORE, flare.x, flare.y, `FLARE +${FLARE_SCORE * state.multiplier}`);
      burst(state.particles, flare.x, flare.y, '#ff6ec7', 18, 220);
      audio.flare();
    }
  }
  for (let i = state.hearts.length - 1; i >= 0; i -= 1) {
    const heart = state.hearts[i];
    if (dist(player.x, player.y, heart.x, heart.y) < pr + heart.r + 6) {
      state.hearts.splice(i, 1);
      if (state.lives < LIVES_MAX) {
        state.lives += 1;
        popup(state.popups, heart.x, heart.y, '+1 LIFE', '#ff5a6e', true);
      } else {
        addScore(state, 100, heart.x, heart.y, '+100');
      }
      burst(state.particles, heart.x, heart.y, '#ff5a6e', 12, 160);
      audio.heart();
    }
  }
  for (let i = state.shields.length - 1; i >= 0; i -= 1) {
    const shield = state.shields[i];
    if (dist(player.x, player.y, shield.x, shield.y) < pr + shield.r + 6) {
      state.shields.splice(i, 1);
      player.shield = true;
      popup(state.popups, shield.x, shield.y, 'SHIELD UP', '#6fd3ff', true);
      burst(state.particles, shield.x, shield.y, '#6fd3ff', 12, 160);
      audio.heart();
    }
  }

  for (const stone of state.stones) {
    events |= nearMissCheck(state, stone, audio);
    if (dist(player.x, player.y, stone.x, stone.y) < pr + stone.r - 4) {
      events |= hurtPlayer(state, audio, stone.x, stone.y);
      if (state.screen === SCREEN_OVER) return events;
    }
  }
  for (const bat of state.bats) {
    events |= nearMissCheck(state, bat, audio);
    if (dist(player.x, player.y, bat.x, bat.y) < pr + bat.r - 4) {
      events |= hurtPlayer(state, audio, bat.x, bat.y);
      if (state.screen === SCREEN_OVER) return events;
    }
  }
  for (const serpent of state.serpents) {
    events |= nearMissCheck(state, serpent, audio);
    if (dist(player.x, player.y, serpent.x, serpent.y) < pr + serpent.r - 2) {
      events |= hurtPlayer(state, audio, serpent.x, serpent.y);
      if (state.screen === SCREEN_OVER) return events;
    }
  }
  return events;
}

function updateFx(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const p = state.popups[i];
    p.life -= dt;
    p.y -= 42 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }
  for (const mote of state.motes) {
    mote.y -= mote.speed * dt;
    mote.sway += dt;
    mote.x += Math.sin(mote.sway) * 8 * dt;
    if (mote.y < -6) {
      mote.y = VIEW.height + 6;
      mote.x = state.rand() * VIEW.width;
    }
  }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.6);
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.multiplier = 1;
    }
  }
}

/** Advance the world one fixed step. `input` may be a stub in staged scenes. */
export function stepWorld(state, dt, input, audio) {
  state.time += dt;
  if (state.screen !== SCREEN_PLAY) return 0;

  // A gust blows through the cavern every so often, shoving everything sideways.
  state.gust.timer -= dt;
  if (state.gust.timer <= 0) {
    state.gust.timer = GUST.every;
    state.gust.active = GUST.duration;
    state.gust.dir = state.rand() < 0.5 ? -1 : 1;
    state.banner = state.gust.dir < 0 ? 'GUST — wind from the east!' : 'GUST — wind from the west!';
    state.bannerT = 1.6;
  }
  if (state.gust.active > 0) state.gust.active -= dt;

  updatePlayer(state, dt, input, audio);
  updateSpawns(state, dt);
  updateHazards(state, dt);
  const events = updateCollisions(state, audio);
  updateFx(state, dt);
  return events;
}

/** Idle drift behind the title screen: the cavern lives even before you play. */
export function stepTitle(state, dt) {
  state.time += dt;
  const player = state.player;
  player.bob += dt;
  player.y = VIEW.height / 2 + Math.sin(player.bob * 0.8) * 26;
  player.x = VIEW.width / 2 + Math.sin(player.bob * 0.4) * 60;
  updateHazards(state, dt);
  updateFx(state, dt);
  if (state.orbs.length < 5 && state.rand() < dt * 0.5) state.orbs.push(spawnOrb(state.rand, 1));
}

export { createRandom };
export { STEP };
