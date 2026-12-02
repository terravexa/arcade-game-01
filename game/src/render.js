// Everything the player sees: the cavern, the wisp, the hazards, the HUD and
// the four screens. All art is drawn in code — circles, polygons and gradients
// — so the game ships no image files at all.
import { VIEW, PLAYER, COMBO_WINDOW, LIVES_MAX, COLORS } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './world.js';
import { KIND_ORB, KIND_FLARE, KIND_HEART, KIND_SHIELD, KIND_STONE, KIND_BAT, KIND_SERPENT } from './entities.js';

const GROUND_Y = VIEW.height - 46;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha ?? 1;
  ctx.font = `${weight ?? 700} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(8, 8, 20, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Far cave wall: dark humps along the bottom.
  ctx.fillStyle = COLORS.caveFar;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, VIEW.height - 150 - Math.sin(x * 0.011 + 1.7) * 46);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();

  // Near cave wall with stalactites hanging from the top.
  ctx.fillStyle = COLORS.cave;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(VIEW.width, 0);
  for (let x = VIEW.width; x >= 0; x -= 90) {
    ctx.lineTo(x, 26 + Math.abs(Math.sin(x * 0.013 + 0.6)) * 42);
  }
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 110) {
    ctx.lineTo(x, VIEW.height - 40 - Math.abs(Math.sin(x * 0.009 + 2.2)) * 30);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();

  // Drifting motes of light.
  for (const mote of state.motes) {
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(mote.sway * 2);
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The floor: a warm ledge the wisp hovers above.
  ctx.fillStyle = '#241c3e';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#3a2d5e';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 4);
}

function drawOrb(ctx, orb) {
  const pulse = 1 + Math.sin(orb.t * 4 + orb.phase) * 0.12;
  ctx.save();
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.r * 0.45 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlare(ctx, flare) {
  const pulse = 1 + Math.sin(flare.t * 6 + flare.phase) * 0.2;
  ctx.save();
  ctx.shadowColor = COLORS.flare;
  ctx.shadowBlur = 24;
  ctx.fillStyle = COLORS.flare;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + flare.t;
    const r = i % 2 === 0 ? flare.r * 1.5 * pulse : flare.r * 0.6;
    const x = flare.x + Math.cos(a) * r;
    const y = flare.y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe3f2';
  ctx.beginPath();
  ctx.arc(flare.x, flare.y, flare.r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, heart) {
  const s = heart.r / 10;
  ctx.save();
  ctx.translate(heart.x, heart.y + Math.sin(heart.t * 3) * 3);
  ctx.scale(s, s);
  ctx.shadowColor = COLORS.heart;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.heart;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-11, -2, -8, -11, 0, -5);
  ctx.bezierCurveTo(8, -11, 11, -2, 0, 8);
  ctx.fill();
  ctx.restore();
}

function drawShieldPickup(ctx, shield) {
  ctx.save();
  ctx.translate(shield.x, shield.y);
  ctx.shadowColor = COLORS.shield;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = COLORS.shield;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(11, -7);
  ctx.lineTo(11, 2);
  ctx.quadraticCurveTo(11, 11, 0, 14);
  ctx.quadraticCurveTo(-11, 11, -11, 2);
  ctx.lineTo(-11, -7);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(111, 211, 255, 0.35)';
  ctx.fill();
  ctx.restore();
}

function drawStone(ctx, stone) {
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = COLORS.stone;
  ctx.strokeStyle = COLORS.stoneDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < stone.sides; i += 1) {
    const a = (i / stone.sides) * Math.PI * 2;
    const r = stone.r * (i % 2 === 0 ? 1 : 0.82);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 220, 160, 0.25)';
  ctx.beginPath();
  ctx.arc(-stone.r * 0.25, -stone.r * 0.3, stone.r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBat(ctx, bat) {
  const flap = Math.sin(bat.t * 14 + bat.phase) * 0.55;
  const dir = bat.vx >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(bat.x, bat.y);
  ctx.scale(dir, 1);
  ctx.fillStyle = COLORS.bat;
  ctx.strokeStyle = '#6a4fd8';
  ctx.lineWidth = 2;
  // Wings.
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(-26, -18 - flap * 22, -34, 4 - flap * 10);
  ctx.quadraticCurveTo(-18, 2, -6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(26, -18 - flap * 22, 34, 4 - flap * 10);
  ctx.quadraticCurveTo(18, 2, 6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Body and ears.
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.lineTo(-11, -16);
  ctx.lineTo(-3, -10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -7);
  ctx.lineTo(11, -16);
  ctx.lineTo(3, -10);
  ctx.closePath();
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.arc(5, -2, 2.6, 0, Math.PI * 2);
  ctx.arc(10, -2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSerpent(ctx, serpent) {
  const trail = [];
  for (let i = serpent.segments; i >= 0; i -= 1) {
    const back = i * 14;
    const dir = serpent.vx >= 0 ? -1 : 1;
    const x = serpent.x + dir * back;
    const y = serpent.baseY + Math.sin((serpent.t - i * 0.12) * serpent.freq + serpent.phase) * serpent.amp;
    trail.push({ x, y, r: serpent.r * (1 - i * 0.11) });
  }
  ctx.save();
  for (const seg of trail) {
    ctx.fillStyle = '#c22f2f';
    ctx.beginPath();
    ctx.arc(seg.x, seg.y, Math.max(3, seg.r), 0, Math.PI * 2);
    ctx.fill();
  }
  // Head with horns and eyes.
  const head = trail[trail.length - 1];
  ctx.fillStyle = COLORS.serpent;
  ctx.beginPath();
  ctx.arc(head.x, head.y, serpent.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath();
  ctx.arc(head.x + (serpent.vx >= 0 ? 5 : -5), head.y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b0a0a';
  ctx.beginPath();
  ctx.arc(head.x + (serpent.vx >= 0 ? 5 : -5), head.y - 4, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const flicker = 1 + Math.sin(p.bob * 9) * 0.08;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(p.bob * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  // Flame tail, streaming behind the direction of travel.
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 40) {
    const tx = -p.vx / speed;
    const ty = -p.vy / speed;
    for (let i = 1; i <= 4; i += 1) {
      ctx.globalAlpha = (0.5 - i * 0.1) * (p.invuln > 0 ? 0.5 : 1);
      ctx.fillStyle = i % 2 ? '#ff9d3c' : '#ffd75e';
      ctx.beginPath();
      ctx.arc(tx * i * 11, ty * i * 11 + Math.sin(p.bob * 12 + i) * 3, (11 - i * 1.8) * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = p.invuln > 0 && Math.floor(p.bob * 14) % 2 === 0 ? 0.35 : 1;
  }
  ctx.shadowColor = COLORS.wisp;
  ctx.shadowBlur = p.dashT > 0 ? 40 : 26;
  ctx.fillStyle = COLORS.wisp;
  ctx.beginPath();
  ctx.arc(0, 0, p.r * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.wispCore;
  ctx.beginPath();
  ctx.arc(0, 0, p.r * 0.55 * flicker, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, looking where the wisp moves.
  const lookX = speed > 40 ? (p.vx / speed) * 4 : 0;
  const lookY = speed > 40 ? (p.vy / speed) * 4 : 0;
  ctx.fillStyle = '#2b1a08';
  ctx.beginPath();
  ctx.arc(-5 + lookX, -2 + lookY, 2.6, 0, Math.PI * 2);
  ctx.arc(5 + lookX, -2 + lookY, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = COLORS.shield;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.8 + Math.sin(p.bob * 6) * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  for (const p of state.popups) {
    text(ctx, p.text, p.x, p.y, p.big ? 30 : 21, p.color, 'center', 800, Math.min(1, p.life * 1.6));
  }
}

function drawHeartIcon(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.9, 0.9);
  ctx.fillStyle = filled ? COLORS.heart : 'rgba(255, 90, 110, 0.25)';
  ctx.strokeStyle = filled ? '#ff8fa0' : 'rgba(255, 143, 160, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-11, -2, -8, -11, 0, -5);
  ctx.bezierCurveTo(8, -11, 11, -2, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Score, top centre — the number the game is about.
  text(ctx, String(state.score), VIEW.width / 2, 40, 44, '#ffffff', 'center', 800);
  text(ctx, `BEST ${state.best}`, VIEW.width / 2, 70, 15, COLORS.dim, 'center', 700);

  // Lives, top left, as hearts.
  for (let i = 0; i < LIVES_MAX; i += 1) {
    drawHeartIcon(ctx, 34 + i * 30, 40, i < state.lives);
  }
  text(ctx, 'LIVES', 34, 66, 12, COLORS.dim, 'left', 700);

  // Wave, top right.
  text(ctx, `WAVE ${state.wave}`, VIEW.width - 30, 40, 26, COLORS.gold, 'right', 800);
  text(ctx, `${state.collected}/${state.quota} embers`, VIEW.width - 30, 66, 13, COLORS.dim, 'right', 700);

  // Combo meter under the score.
  if (state.combo >= 2) {
    const w = 150;
    const frac = Math.max(0, state.comboTimer / COMBO_WINDOW);
    ctx.fillStyle = 'rgba(255, 215, 94, 0.25)';
    rr(ctx, VIEW.width / 2 - w / 2, 88, w, 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    rr(ctx, VIEW.width / 2 - w / 2, 88, w * frac, 8, 4);
    ctx.fill();
    text(ctx, `COMBO x${state.multiplier}`, VIEW.width / 2, 112, 16, COLORS.gold, 'center', 800);
  }

  // Dash cooldown, bottom left.
  const dashFrac = 1 - Math.max(0, state.player.dashCd) / PLAYER.dashCooldown;
  ctx.fillStyle = 'rgba(255, 207, 92, 0.25)';
  rr(ctx, 30, VIEW.height - 34, 120, 8, 4);
  ctx.fill();
  ctx.fillStyle = dashFrac >= 1 ? '#ffd75e' : '#8f86b8';
  rr(ctx, 30, VIEW.height - 34, 120 * dashFrac, 8, 4);
  ctx.fill();
  text(ctx, dashFrac >= 1 ? 'DASH READY — SPACE / CLICK' : 'DASH…', 30, VIEW.height - 48, 13, COLORS.dim, 'left', 700);

  // Gust warning.
  if (state.gust.active > 0) {
    text(ctx, state.gust.dir < 0 ? '◀ GUST ▶' : '▶ GUST ◀', VIEW.width / 2, 150, 20, '#6fd3ff', 'center', 800, 0.7 + Math.sin(state.time * 10) * 0.3);
  }

  // Wave banner.
  if (state.bannerT > 0) {
    text(ctx, state.banner, VIEW.width / 2, VIEW.height / 2 - 120, 34, '#ffffff', 'center', 800, Math.min(1, state.bannerT));
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8, 8, 22, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'EMBERWISP', VIEW.width / 2, 168, 92, COLORS.gold, 'center', 900);
  text(ctx, 'a little light in a falling dark', VIEW.width / 2, 226, 24, COLORS.dim, 'center', 600);
  text(ctx, 'Gather the ember-orbs. Dodge the stones, bats and serpents.', VIEW.width / 2, 320, 22, '#ffffff', 'center', 700);
  text(ctx, 'Chain orbs fast for a combo up to x5. Dash through danger for CLOSE! bonuses.', VIEW.width / 2, 352, 20, COLORS.dim, 'center', 600);
  text(ctx, 'MOVE  WASD / ARROWS / MOUSE      DASH  SPACE / CLICK', VIEW.width / 2, 420, 20, '#ffffff', 'center', 700);
  text(ctx, 'PAUSE  P      MUTE  M', VIEW.width / 2, 452, 18, COLORS.dim, 'center', 600);
  const blink = 0.65 + Math.sin(state.time * 4) * 0.35;
  text(ctx, 'PRESS ENTER OR CLICK TO BEGIN', VIEW.width / 2, 530, 26, '#ffffff', 'center', 800, blink);
  if (state.best > 0) text(ctx, `BEST SCORE  ${state.best}`, VIEW.width / 2, 584, 20, COLORS.gold, 'center', 700);
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(8, 8, 22, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 40, 64, '#ffffff', 'center', 900);
  text(ctx, 'Press P or click to keep playing', VIEW.width / 2, VIEW.height / 2 + 30, 22, COLORS.dim, 'center', 600);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'THE LIGHT GOES OUT', VIEW.width / 2, 170, 56, '#ff8fa0', 'center', 900);
  text(ctx, 'FINAL SCORE', VIEW.width / 2, 268, 22, COLORS.dim, 'center', 700);
  text(ctx, String(state.score), VIEW.width / 2, 336, 84, '#ffffff', 'center', 900);
  text(ctx, `WAVE ${state.wave}  •  ${state.stats.orbs} EMBERS  •  ${state.stats.nearMiss} CLOSE CALLS`, VIEW.width / 2, 408, 20, COLORS.dim, 'center', 700);
  if (state.score >= state.best && state.score > 0) {
    text(ctx, 'NEW BEST!', VIEW.width / 2, 452, 26, COLORS.gold, 'center', 800);
  } else {
    text(ctx, `BEST  ${state.best}`, VIEW.width / 2, 452, 22, COLORS.gold, 'center', 700);
  }
  const blink = 0.65 + Math.sin(state.time * 4) * 0.35;
  text(ctx, 'PRESS ENTER OR CLICK TO PLAY AGAIN', VIEW.width / 2, 540, 24, '#ffffff', 'center', 800, blink);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function draw(state) {
    ctx.save();
    if (state.shake > 0) {
      const s = state.shake;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawBackground(ctx, state);
    for (const orb of state.orbs) drawOrb(ctx, orb);
    for (const flare of state.flares) drawFlare(ctx, flare);
    for (const heart of state.hearts) drawHeart(ctx, heart);
    for (const shield of state.shields) drawShieldPickup(ctx, shield);
    for (const stone of state.stones) drawStone(ctx, stone);
    for (const bat of state.bats) drawBat(ctx, bat);
    for (const serpent of state.serpents) drawSerpent(ctx, serpent);
    drawPlayer(ctx, state);
    drawParticles(ctx, state);
    drawPopups(ctx, state);
    ctx.restore();

    // Hit flash, over the world but under the HUD.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 60, ${state.flash * 0.55})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    if (state.screen !== SCREEN_TITLE) drawHud(ctx, state);
    if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (state.screen === SCREEN_PAUSED) drawPaused(ctx, state);
    else if (state.screen === SCREEN_OVER) drawOver(ctx, state);
  }

  return { draw };
}
