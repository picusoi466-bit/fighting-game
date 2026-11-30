// Night rooftop stage: gradient sky, stars, moon with glow, two-layer skyline,
// red torii gate, paper lanterns, drifting embers, tiled rooftop floor.
import { VIEW_W, VIEW_H, FLOOR_Y } from './config.js';
import { range } from './random.js';

export function makeStage(rng) {
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * 420, r: range(rng, 0.6, 2.1), tw: range(rng, 0, 6.28) });
  }
  const back = [];
  for (let i = 0; i < 14; i++) {
    back.push({ x: i * 96 + range(rng, -20, 20), w: range(rng, 56, 110), h: range(rng, 120, 260) });
  }
  const front = [];
  for (let i = 0; i < 12; i++) {
    front.push({ x: i * 112 + range(rng, -24, 24), w: range(rng, 70, 130), h: range(rng, 180, 330) });
  }
  const embers = [];
  for (let i = 0; i < 46; i++) {
    embers.push({ x: rng() * VIEW_W, y: range(rng, 200, FLOOR_Y), s: range(rng, 0.4, 1.4), v: range(rng, 8, 26), ph: rng() * 6.28 });
  }
  const lanterns = [130, 420, 880, 1150];
  return { stars, back, front, embers, lanterns, t: 0 };
}

export function drawStage(ctx, stage, dt, flash) {
  stage.t += dt;
  const t = stage.t;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0b0620');
  sky.addColorStop(0.45, '#1c1040');
  sky.addColorStop(0.75, '#3a1c4d');
  sky.addColorStop(1, '#120a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars.
  for (const s of stage.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with halo.
  const mx = 1010, my = 118, mr = 62;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
  halo.addColorStop(0, 'rgba(255,244,200,0.5)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.fillStyle = '#ffefb8';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(220,190,120,0.55)';
  ctx.beginPath(); ctx.arc(mx - 18, my - 8, 11, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 14, my + 16, 8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 22, my - 20, 6, 0, 6.29); ctx.fill();

  // Back skyline (far, hazy purple).
  ctx.fillStyle = '#241740';
  for (const b of stage.back) {
    ctx.fillRect(b.x, FLOOR_Y - b.h, b.w, b.h);
  }
  // Lit windows, back layer.
  for (const b of stage.back) {
    for (let wy = FLOOR_Y - b.h + 14; wy < FLOOR_Y - 16; wy += 34) {
      for (let wx = b.x + 10; wx < b.x + b.w - 12; wx += 26) {
        const lit = ((wx * 7 + wy * 13) % 5) < 2;
        ctx.fillStyle = lit ? 'rgba(255,190,90,0.75)' : 'rgba(140,200,255,0.5)';
        ctx.fillRect(wx, wy, 10, 14);
      }
    }
  }

  // Torii gate (right side, deep red).
  ctx.fillStyle = '#8e1f1f';
  ctx.fillRect(972, 452, 18, 216);
  ctx.fillRect(1158, 452, 18, 216);
  ctx.fillStyle = '#a82424';
  ctx.fillRect(946, 428, 256, 22);
  ctx.fillRect(968, 470, 212, 14);
  ctx.fillStyle = '#c22f2f';
  ctx.fillRect(946, 424, 256, 6);

  // Front skyline (near, dark).
  ctx.fillStyle = '#150e2c';
  for (const b of stage.front) {
    ctx.fillRect(b.x, FLOOR_Y - b.h, b.w, b.h);
  }
  for (const b of stage.front) {
    for (let wy = FLOOR_Y - b.h + 16; wy < FLOOR_Y - 16; wy += 36) {
      for (let wx = b.x + 12; wx < b.x + b.w - 14; wx += 30) {
        const lit = ((wx * 11 + wy * 7) % 4) < 2;
        ctx.fillStyle = lit ? 'rgba(255,170,70,0.8)' : 'rgba(120,190,255,0.45)';
        ctx.fillRect(wx, wy, 11, 15);
      }
    }
  }

  // Paper lanterns, gently swaying.
  for (const lx of stage.lanterns) {
    const sway = Math.sin(t * 0.9 + lx) * 5;
    const ly = 268;
    ctx.strokeStyle = 'rgba(200,160,90,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 150); ctx.lineTo(lx + sway, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx + sway, ly + 34, 4, lx + sway, ly + 34, 74);
    glow.addColorStop(0, 'rgba(255,170,60,0.55)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx + sway - 74, ly - 40, 148, 148);
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath(); ctx.ellipse(lx + sway, ly + 34, 22, 30, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffc46b';
    ctx.beginPath(); ctx.ellipse(lx + sway, ly + 34, 14, 22, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7a3c00';
    ctx.fillRect(lx + sway - 8, ly + 2, 16, 6);
    ctx.fillRect(lx + sway - 8, ly + 62, 16, 6);
  }

  // Rooftop floor.
  ctx.fillStyle = '#1d1433';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#241a40';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < VIEW_W; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y + 6); ctx.lineTo(x, VIEW_H); ctx.stroke();
  }
  for (let y = FLOOR_Y + 34; y < VIEW_H; y += 34) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }

  // Drifting embers.
  for (const e of stage.embers) {
    e.y -= e.v * dt;
    e.x += Math.sin(t * 1.4 + e.ph) * 12 * dt;
    if (e.y < 180) { e.y = FLOOR_Y - 10; e.x = (e.x + 137) % VIEW_W; }
    const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 2 + e.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.s + 1, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Full-screen flash (super firing) — drawn by render, not here; flash param kept for API.
  void flash;
}
