// Ember Clash v2 — the night rooftop stage. Layered parallax skyline, a big
// glowing moon, a torii gate, swaying paper lanterns, and a foreground roof
// edge for depth. All dressing is seeded so the stage looks identical every run.

import { VIEW_W, VIEW_H, GROUND_Y, LANTERNS, SKYLINE } from './config.js';
import { makeRng, rngInt, rngRange } from './random.js';

// Precompute the skyline once: building silhouettes + lit windows per layer.
function buildLayer(seed, baseY, count) {
  const rng = makeRng(seed);
  const buildings = [];
  let x = -40;
  while (x < VIEW_W + 40) {
    const w = rngInt(rng, 60, 150);
    const h = rngInt(rng, 90, 260);
    const windows = [];
    const cols = Math.floor(w / 22);
    const rows = Math.floor(h / 26);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (rng() < 0.28) {
          windows.push({
            x: x + 8 + c * 22,
            y: baseY - h + 10 + r * 26,
            warm: rng() < 0.7,
          });
        }
      }
    }
    const antenna = rng() < 0.35;
    buildings.push({ x, w, h, windows, antenna });
    x += w + rngInt(rng, 4, 26);
  }
  return { baseY, buildings };
}

const farLayer = buildLayer(SKYLINE.far.seed, SKYLINE.far.baseY, SKYLINE.far.windows);
const nearLayer = buildLayer(SKYLINE.near.seed, SKYLINE.near.baseY, SKYLINE.near.windows);

// Drifting clouds, seeded positions.
const clouds = (() => {
  const rng = makeRng(77);
  const list = [];
  for (let i = 0; i < 7; i++) {
    list.push({ x: rngRange(rng, 0, VIEW_W), y: rngRange(rng, 40, 240), s: rngRange(rng, 0.6, 1.4), v: rngRange(rng, 0.08, 0.25) });
  }
  return list;
})();

// Floating embers in the air, seeded.
export function makeEmbers(seed, count) {
  const rng = makeRng(seed);
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: rngRange(rng, 0, VIEW_W),
      y: rngRange(rng, 100, GROUND_Y - 20),
      vy: rngRange(rng, -0.35, -0.1),
      sway: rngRange(rng, 0.2, 0.8),
      phase: rngRange(rng, 0, Math.PI * 2),
      size: rngRange(rng, 1.5, 3.5),
      ember: rng() < 0.6,
    });
  }
  return list;
}

export function updateEmbers(embers, frame) {
  for (const e of embers) {
    e.y += e.vy;
    e.x += Math.sin(frame * 0.02 + e.phase) * e.sway * 0.4;
    if (e.y < 60) {
      e.y = GROUND_Y - 20;
      e.x = (e.x + 400) % VIEW_W;
    }
  }
}

function drawSkylineLayer(ctx, layer, color, parallax, frame) {
  ctx.fillStyle = color;
  for (const b of layer.buildings) {
    const bx = b.x - parallax * 20;
    ctx.fillRect(bx, layer.baseY - b.h, b.w, b.h);
    if (b.antenna) {
      ctx.fillRect(bx + b.w / 2 - 1, layer.baseY - b.h - 26, 2, 26);
      ctx.fillStyle = '#ff4d4d';
      ctx.beginPath();
      ctx.arc(bx + b.w / 2, layer.baseY - b.h - 28, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
    }
    for (const w of b.windows) {
      ctx.fillStyle = w.warm ? 'rgba(255,196,110,0.85)' : 'rgba(150,210,255,0.7)';
      ctx.fillRect(w.x - parallax * 20, w.y, 8, 11);
    }
    ctx.fillStyle = color;
  }
}

export function drawStage(ctx, frame, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0b0620');
  sky.addColorStop(0.45, '#2a1445');
  sky.addColorStop(0.72, '#6b2a4d');
  sky.addColorStop(0.88, '#c65a2e');
  sky.addColorStop(1, '#1a0b26');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  const starRng = makeRng(55);
  for (let i = 0; i < 70; i++) {
    const sx = starRng() * VIEW_W;
    const sy = starRng() * 260;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.02 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Big moon with glow (top right).
  const mx = 1020;
  const my = 150;
  const glow = ctx.createRadialGradient(mx, my, 20, mx, my, 190);
  glow.addColorStop(0, 'rgba(255,240,200,0.5)');
  glow.addColorStop(0.5, 'rgba(255,220,150,0.16)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 190, my - 190, 380, 380);
  ctx.fillStyle = '#ffedbe';
  ctx.beginPath();
  ctx.arc(mx, my, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,190,140,0.5)';
  ctx.beginPath();
  ctx.arc(mx - 18, my - 10, 12, 0, Math.PI * 2);
  ctx.arc(mx + 22, my + 16, 9, 0, Math.PI * 2);
  ctx.arc(mx + 8, my - 26, 6, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(40,24,64,0.75)';
  for (const c of clouds) {
    const cx = ((c.x + frame * c.v) % (VIEW_W + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 90 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 50 * c.s, c.y + 8, 60 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax skylines.
  drawSkylineLayer(ctx, farLayer, SKYLINE.far.color, 0.4, frame);
  drawSkylineLayer(ctx, nearLayer, SKYLINE.near.color, 1.0, frame);

  // Torii gate silhouette, center-left behind the fighters.
  ctx.fillStyle = '#120a20';
  ctx.fillRect(392, 420, 14, 228);
  ctx.fillRect(494, 420, 14, 228);
  ctx.beginPath();
  ctx.moveTo(360, 428);
  ctx.quadraticCurveTo(450, 402, 540, 428);
  ctx.lineTo(540, 448);
  ctx.quadraticCurveTo(450, 424, 360, 448);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(378, 470, 144, 12);
  ctx.fillRect(398, 520, 104, 10);

  // Paper lanterns, glowing and swaying.
  for (const l of LANTERNS) {
    const sway = Math.sin(time * 0.9 + l.phase) * 6;
    const lx = l.x + sway;
    ctx.strokeStyle = 'rgba(20,10,30,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 64);
    ctx.lineTo(lx, l.y - l.r);
    ctx.stroke();
    const lg = ctx.createRadialGradient(lx, l.y, 2, lx, l.y, l.r * 2.6);
    lg.addColorStop(0, 'rgba(255,170,60,0.75)');
    lg.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, l.y, l.r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.ellipse(lx, l.y, l.r * 0.72, l.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.ellipse(lx, l.y, l.r * 0.5, l.r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,0,0.6)';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(lx - l.r * 0.6, l.y + i * l.r * 0.4);
      ctx.quadraticCurveTo(lx, l.y + i * l.r * 0.4 + 4, lx + l.r * 0.6, l.y + i * l.r * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a2d00';
    ctx.fillRect(lx - 5, l.y - l.r - 5, 10, 5);
    ctx.fillRect(lx - 5, l.y + l.r, 10, 5);
  }

  // Rooftop floor: dark tiles with a warm edge highlight.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#2c1f3d');
  floor.addColorStop(0.12, '#241a33');
  floor.addColorStop(1, '#120a1c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#ff8c2e';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(255,140,46,0.25)';
  ctx.fillRect(0, GROUND_Y + 3, VIEW_W, 2);
  // Tile seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let x = 40; x < VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 6);
    ctx.lineTo(x - 30, VIEW_H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 52);
  ctx.lineTo(VIEW_W, GROUND_Y + 52);
  ctx.stroke();

  // Foreground rooftop edge (lower roof in front, bottom of frame) for depth.
  ctx.fillStyle = '#0a0512';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, VIEW_H - 46);
  ctx.lineTo(220, VIEW_H - 26);
  ctx.lineTo(460, VIEW_H - 40);
  ctx.lineTo(820, VIEW_H - 24);
  ctx.lineTo(1080, VIEW_H - 44);
  ctx.lineTo(VIEW_W, VIEW_H - 30);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,140,46,0.18)';
  ctx.fillRect(0, VIEW_H - 46, 220, 2);
}
