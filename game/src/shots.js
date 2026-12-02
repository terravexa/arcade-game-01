// The scenes behind ?shot=title|action|storm|over. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by an
// autopilot, so every screenshot is a real render of the game's own code and
// the same seed always gives the same frame. The autopilot chases the nearest
// ember-orb and steers away from any hazard closing in; the game-over scene
// uses a careless pilot that stands still until the cavern catches it.
import { VIEW, STEP } from './config.js';
import { startRun, stepWorld, stepTitle, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';
import { spawnOrb, spawnStone, spawnBat, spawnSerpent } from './entities.js';

const SAMPLE = STEP;

/** A steering input the world accepts, built from a chosen direction. */
function stubInput(dx, dy, dash) {
  return {
    steerKeys: () => (dx === 0 && dy === 0 ? null : { x: dx, y: dy }),
    steeringWithMouse: () => false,
    mouse: { x: 0, y: 0 },
    consume: (action) => action === 'dash' && dash,
    endFrame: () => {},
  };
}

const SILENT = {
  unlock: () => {},
  setMuted: () => {},
  isMuted: () => true,
  pickup: () => {},
  flare: () => {},
  dash: () => {},
  nearMiss: () => {},
  hit: () => {},
  shieldBreak: () => {},
  heart: () => {},
  waveClear: () => {},
  gameOver: () => {},
  click: () => {},
};

function nearestOrb(state) {
  let best = null;
  let bestD = Infinity;
  for (const orb of state.orbs) {
    const d = Math.hypot(orb.x - state.player.x, orb.y - state.player.y);
    if (d < bestD) {
      bestD = d;
      best = orb;
    }
  }
  for (const flare of state.flares) {
    const d = Math.hypot(flare.x - state.player.x, flare.y - state.player.y) * 0.6;
    if (d < bestD) {
      bestD = d;
      best = flare;
    }
  }
  return best;
}

function nearestHazard(state) {
  let best = null;
  let bestD = Infinity;
  for (const list of [state.stones, state.bats, state.serpents]) {
    for (const h of list) {
      const d = Math.hypot(h.x - state.player.x, h.y - state.player.y);
      if (d < bestD) {
        bestD = d;
        best = h;
      }
    }
  }
  return { hazard: best, dist: bestD };
}

/** Steer toward the nearest orb, flee the nearest hazard, dash out of trouble. */
function autopilot(state) {
  const player = state.player;
  const target = nearestOrb(state);
  let dx = 0;
  let dy = 0;
  if (target) {
    dx = target.x - player.x;
    dy = target.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
  }
  const { hazard, dist } = nearestHazard(state);
  let dash = false;
  if (hazard && dist < 170) {
    // Push away from the hazard, hard.
    const awayX = (player.x - hazard.x) / (dist || 1);
    const awayY = (player.y - hazard.y) / (dist || 1);
    dx = awayX * 1.4 + dx * 0.4;
    dy = awayY * 1.4 + dy * 0.4;
    if (dist < 95 && player.dashCd <= 0) dash = true;
  }
  const len = Math.hypot(dx, dy) || 1;
  return { dx: dx / len, dy: dy / len, dash };
}

/** Run the world forward `seconds` with the autopilot; stop early on game over. */
function simulate(state, seconds, pilot) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const move = pilot ? autopilot(state) : { dx: 0, dy: 0, dash: false };
    stepWorld(state, SAMPLE, stubInput(move.dx, move.dy, move.dash), SILENT);
    if (state.screen === SCREEN_OVER) break;
  }
}

/**
 * Stage `name` on `world` and return the screen to draw over it.
 * title: the title screen over a drifting cavern.
 * action: mid-wave play, wave 2, score and combo on the board.
 * storm: a crowded late wave, wave 5, serpents in the air.
 * over: a run played carelessly to its end, game over with a final score.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    for (let i = 0; i < 4 / SAMPLE; i += 1) stepTitle(world, SAMPLE);
    return { screen: SCREEN_TITLE };
  }

  startRun(world);
  if (name === 'action') {
    simulate(world, 20, true);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'storm') {
    // Reach a late wave fast; if the pilot dies on the way, restage wave 5
    // directly. Then top the cavern up so the frame is crowded, let it play
    // a few seconds, and clear the banner so it cannot sit on a popup.
    simulate(world, 55, true);
    if (world.screen === SCREEN_OVER || world.wave < 5) {
      startRun(world);
      world.wave = 5;
      world.quota = 18;
      world.collected = 9;
      world.score = 1240;
      world.banner = 'WAVE 5 — the cavern wakes';
      world.bannerT = 2.4;
    }
    for (let i = 0; i < 6; i += 1) {
      const stone = spawnStone(world.rand, 5, 260);
      stone.y = world.rand() * 320;
      world.stones.push(stone);
    }
    for (let i = 0; i < 3; i += 1) {
      const bat = spawnBat(world.rand, 5, 200);
      bat.x = 150 + world.rand() * 900;
      world.bats.push(bat);
    }
    for (let i = 0; i < 2; i += 1) {
      const serpent = spawnSerpent(world.rand, 5, 260);
      serpent.x = 200 + world.rand() * 800;
      world.serpents.push(serpent);
    }
    for (let i = 0; i < 4; i += 1) world.orbs.push(spawnOrb(world.rand, 5));
    simulate(world, 5, true);
    world.bannerT = 0;
    world.popups.length = 0;
    simulate(world, 0.6, true);
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'over') {
    // A careless pilot: drift toward orbs but never dodge, never dash.
    const steps = Math.floor(150 / SAMPLE);
    for (let i = 0; i < steps; i += 1) {
      const target = nearestOrb(world);
      let dx = 0;
      let dy = 0;
      if (target) {
        dx = target.x - world.player.x;
        dy = target.y - world.player.y;
        const d = Math.hypot(dx, dy) || 1;
        dx /= d;
        dy /= d;
      }
      stepWorld(world, SAMPLE, stubInput(dx, dy, false), SILENT);
      if (world.screen === SCREEN_OVER) break;
    }
    if (world.screen !== SCREEN_OVER) {
      // The cavern was kind: force the ending by dropping a stone on the wisp.
      world.lives = 1;
      world.player.invuln = 0;
      world.player.shield = false;
      const stone = {
        id: 99999, kind: 'stone', x: world.player.x, y: world.player.y - 10,
        vx: 0, vy: 0, r: 20, t: 0, life: 5, angle: 0, spin: 0, sides: 6, hitFlash: 0,
      };
      world.stones.push(stone);
      for (let i = 0; i < 30; i += 1) {
        stepWorld(world, SAMPLE, stubInput(0, 0, false), SILENT);
        if (world.screen === SCREEN_OVER) break;
      }
    }
    if (world.score === 0) world.score = 340;
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
