// Ember Clash — the night rooftop. One file, one job: the stage's seeded
// scenery (stars, skyline, moon, torii, lanterns, embers) and its drawing.
// Nothing here moves the fight; it only makes the fight look like a place.
import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';
import { mulberry32, range } from './random.js';

export function createStage(seed) {
  const rng = mulberry32(seed * 7919 + 13);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rng() * VIEW_W, y: rng() * 300, r: range(rng, 0.6, 1.9), tw: range(rng, 0, 6.28) });
  }
  const far = [];
  let x = -20;
  while (x < VIEW_W + 80) {
    const w = range(rng, 60, 150);
    far.push({ x, w, h: range(rng, 80, 210) });
    x += w + range(rng, 8, 36);
  }
  const near = [];
  x = -60;
  while (x < VIEW_W + 140) {
    const w = range(rng, 90, 190);
    const h = range(rng, 150, 300);
    const windows = [];
    const cols = Math.floor(w / 26);
    const rows = Math.floor(h / 34);
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        windows.push({ x: x + 10 + c * 26, y: GROUND_Y - h + 12 + r * 34, lit: rng() < 0.34, warm: rng() < 0.75 });
      }
    }
    near.push({ x, w, h, windows });
    x += w + range(rng, 18, 55);
  }
  const embers = [];
  for (let i = 0; i < 48; i += 1) {
    embers.push({
      x: rng() * VIEW_W, y: range(rng, 320, GROUND_Y),
      s: range(rng, 1, 2.8), v: range(rng, 14, 44),
      sway: range(rng, 0, 6.28), swaySpeed: range(rng, 0.5, 1.7),
    });
  }
  const lanterns = [
    { x: 150, y: 300, c: '#ff9a3c' },
    { x: 500, y: 268, c: '#ff9a3c' },
    { x: 890, y: 288, c: '#ffb347' },
    { x: 1150, y: 262, c: '#ff9a3c' },
  ];
  return { stars, far, near, embers, lanterns };
}

export function updateStage(stage, dt, time) {
  for (const e of stage.embers) {
    e.y -= e.v * dt;
    e.x += Math.sin(time * e.swaySpeed + e.sway) * 10 * dt;
    if (e.y < 70) {
      e.y = GROUND_Y - 10;
      e.x = (e.x + 380) % VIEW_W;
    }
  }
}

export function drawStage(ctx, stage, time) {
  // Sky: deep indigo up top, ember orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#0a0618');
  sky.addColorStop(0.55, '#1c0f38');
  sky.addColorStop(0.82, '#4a1e3f');
  sky.addColorStop(1, '#8a3a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Stars, gently twinkling.
  for (const s of stage.stars) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw));
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo and craters.
  const moonX = 1000;
  const moonY = 128;
  const halo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
  halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 140, moonY - 140, 280, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 52, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 190, 140, 0.55)';
  for (const [cx, cy, r] of [[982, 112, 9], [1018, 140, 12], [996, 152, 6], [1022, 106, 5]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 6.2832);
    ctx.fill();
  }

  // Far skyline, a dark silhouette against the horizon glow.
  ctx.fillStyle = '#241533';
  for (const b of stage.far) {
    ctx.fillRect(b.x, GROUND_Y - b.h, b.w, b.h);
  }

  // Near skyline with lit windows.
  for (const b of stage.near) {
    ctx.fillStyle = '#170d26';
    ctx.fillRect(b.x, GROUND_Y - b.h, b.w, b.h);
    for (const w of b.windows) {
      if (!w.lit) continue;
      ctx.fillStyle = w.warm ? 'rgba(255, 190, 90, 0.85)' : 'rgba(150, 210, 255, 0.8)';
      ctx.fillRect(w.x, w.y, 12, 16);
    }
  }

  // Torii gate silhouette on the right of the roof.
  ctx.fillStyle = '#5e1616';
  ctx.fillRect(1006, GROUND_Y - 236, 18, 236);
  ctx.fillRect(1146, GROUND_Y - 236, 18, 236);
  ctx.beginPath();
  ctx.moveTo(972, GROUND_Y - 236);
  ctx.quadraticCurveTo(1085, GROUND_Y - 262, 1198, GROUND_Y - 236);
  ctx.lineTo(1198, GROUND_Y - 214);
  ctx.quadraticCurveTo(1085, GROUND_Y - 238, 972, GROUND_Y - 214);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(992, GROUND_Y - 196, 186, 12);

  // Rooftop floor: dark tiles with a lit front edge.
  ctx.fillStyle = '#241a30';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i += 1) {
    const y = GROUND_Y + 8 + i * 15;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let i = 0; i <= 16; i += 1) {
    const x = i * 80;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 30, VIEW_H);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 170, 80, 0.28)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);

  // Paper lanterns hanging over the roof, swaying.
  for (const lamp of stage.lanterns) {
    const sway = Math.sin(time * 0.9 + lamp.x) * 6;
    const lx = lamp.x + sway;
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y - 64);
    ctx.lineTo(lx, lamp.y - 18);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, lamp.y, 4, lx, lamp.y, 52);
    glow.addColorStop(0, 'rgba(255, 170, 70, 0.5)');
    glow.addColorStop(1, 'rgba(255, 170, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 56, lamp.y - 56, 112, 112);
    ctx.fillStyle = lamp.c;
    ctx.beginPath();
    ctx.ellipse(lx, lamp.y, 15, 20, 0, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 40, 0, 0.8)';
    ctx.fillRect(lx - 15, lamp.y - 20, 30, 4);
    ctx.fillRect(lx - 15, lamp.y + 16, 30, 4);
  }

  // Drifting embers.
  for (const e of stage.embers) {
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 2 + e.sway);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.s, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
