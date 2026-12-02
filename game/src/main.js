// EMBERWISP — boot and the one loop. Input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between four screens: title, playing, paused and game over.
//
// ?seed=N fixes the cavern's pattern. ?shot=title|action|storm|over (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { VIEW, STEP, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE } from './input.js';
import {
  createWorld, startRun, toTitle, stepWorld, stepTitle,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER,
} from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce() {
  const lines = {
    [SCREEN_TITLE]: 'Emberwisp. Press Enter or click to begin.',
    [SCREEN_PLAY]: `Wave ${world.wave}. Score ${world.score}. ${world.lives} lives.`,
    [SCREEN_PAUSED]: 'Paused.',
    [SCREEN_OVER]: `Game over. Final score ${world.score}.`,
  };
  status.textContent = lines[world.screen] ?? '';
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.best = Math.max(world.best, world.score);
  window.__shotState = {
    screen: world.screen, score: world.score, lives: world.lives,
    wave: world.wave, best: world.best, combo: world.combo,
    orbs: world.orbs.length, stones: world.stones.length,
    bats: world.bats.length, serpents: world.serpents.length,
  };
  let painted = 0;
  function paint() {
    renderer.draw(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  world.best = readBest();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Exposed for play-testing: the live state a test reads without scraping pixels.
  window.__game = {
    get screen() { return world.screen; },
    get score() { return world.score; },
    get lives() { return world.lives; },
    get wave() { return world.wave; },
    get best() { return world.best; },
    get combo() { return world.combo; },
    get orbs() { return world.orbs.length; },
    get stones() { return world.stones.length; },
    get bats() { return world.bats.length; },
    get serpents() { return world.serpents.length; },
    world,
  };

  function setScreen(next) {
    screen = next;
    world.screen = next;
    announce();
  }

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;

    if (input.consume(ACTION_MUTE)) audio.setMuted(!audio.isMuted());
    if (screen === SCREEN_TITLE && input.consume(ACTION_CONFIRM)) {
      audio.unlock();
      audio.click();
      startRun(world);
      setScreen(SCREEN_PLAY);
    } else if (screen === SCREEN_PLAY && input.consume(ACTION_PAUSE)) {
      setScreen(SCREEN_PAUSED);
    } else if (screen === SCREEN_PAUSED && (input.consume(ACTION_PAUSE) || input.consume(ACTION_CONFIRM))) {
      audio.unlock();
      setScreen(SCREEN_PLAY);
    } else if (screen === SCREEN_OVER && input.consume(ACTION_CONFIRM)) {
      audio.unlock();
      audio.click();
      startRun(world);
      setScreen(SCREEN_PLAY);
    }

    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (screen === SCREEN_PLAY) {
        stepWorld(world, STEP, input, audio);
        if (world.screen === SCREEN_OVER) {
          saveBest(world.best);
          setScreen(SCREEN_OVER);
        }
      } else if (screen === SCREEN_TITLE) {
        stepTitle(world, STEP);
      } else {
        // Paused and game over: the cavern holds still, particles settle.
        if (screen === SCREEN_OVER) {
          for (let i = world.particles.length - 1; i >= 0; i -= 1) {
            const p = world.particles[i];
            p.life -= STEP;
            if (p.life <= 0) world.particles.splice(i, 1);
          }
        }
      }
    }

    renderer.draw(world);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  announce();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
