// Ember Clash — everything the eye sees: the night rooftop (moon, torii gate,
// paper lanterns, city lights below), the two vector fighters, the HUD, and
// the hit effects. All art is drawn with canvas paths — no image files.

import { VIEW, STAGE, FIGHTERS } from './config.js';

// Deterministic pseudo-random from two integers, for city windows and stars.
function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return (((h ^ (h >> 16)) >>> 0) % 1000) / 1000;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------- the stage

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0a0a20');
  g.addColorStop(0.45, '#241448');
  g.addColorStop(0.72, '#5a2347');
  g.addColorStop(1, '#8a3b46');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Stars.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) {
    const sx = hash2(i, 7) * VIEW.w;
    const sy = hash2(i, 13) * 380;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The moon, low and huge, with a warm glow.
  const mx = 1010;
  const my = 150;
  const glow = ctx.createRadialGradient(mx, my, 20, mx, my, 190);
  glow.addColorStop(0, 'rgba(255, 240, 200, 0.55)');
  glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 200, my - 200, 400, 400);
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath();
  ctx.arc(mx, my, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 182, 120, 0.5)';
  ctx.beginPath();
  ctx.arc(mx - 22, my - 12, 12, 0, Math.PI * 2);
  ctx.arc(mx + 18, my + 22, 9, 0, Math.PI * 2);
  ctx.arc(mx + 30, my - 28, 7, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds crossing the moon.
  ctx.fillStyle = 'rgba(20, 12, 44, 0.55)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 430 + t * (6 + i * 3)) % (VIEW.w + 360)) - 180;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 90, cy + 8, 110, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCity(ctx) {
  // Distant towers with lit windows, below the rooftop's back edge.
  const base = 560;
  for (let i = 0; i < 26; i++) {
    const bw = 46 + hash2(i, 3) * 60;
    const bh = 60 + hash2(i, 5) * 130;
    const bx = i * 52 - 20;
    ctx.fillStyle = i % 3 === 0 ? '#171232' : '#1d1538';
    ctx.fillRect(bx, base - bh, bw, bh);
    for (let wy = 0; wy < 6; wy++) {
      for (let wx = 0; wx < 4; wx++) {
        if (hash2(i * 7 + wx, wy * 3 + 1) < 0.42) {
          ctx.fillStyle = hash2(i, wx + wy) < 0.5 ? '#ffd98a' : '#9fd8ff';
          ctx.globalAlpha = 0.75;
          ctx.fillRect(bx + 8 + wx * 12, base - bh + 10 + wy * 15, 6, 8);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  // A warm haze over the city.
  const haze = ctx.createLinearGradient(0, 480, 0, 580);
  haze.addColorStop(0, 'rgba(255, 150, 90, 0)');
  haze.addColorStop(1, 'rgba(255, 150, 90, 0.10)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 480, VIEW.w, 100);
}

function drawTorii(ctx) {
  // The vermilion gate stands at the back of the rooftop, centre stage.
  const gx = 850;
  const gy = STAGE.groundY;
  ctx.fillStyle = '#8e1f1f';
  ctx.fillRect(gx - 118, gy - 330, 236, 26);
  ctx.fillStyle = '#a82424';
  ctx.fillRect(gx - 96, gy - 296, 192, 18);
  ctx.fillStyle = '#7c1a1a';
  ctx.fillRect(gx - 92, gy - 278, 16, 278);
  ctx.fillRect(gx + 76, gy - 278, 16, 278);
  ctx.fillStyle = '#2a2a3d';
  ctx.fillRect(gx - 14, gy - 268, 28, 16);
  ctx.fillStyle = '#c22a2a';
  ctx.beginPath();
  ctx.moveTo(gx - 128, gy - 330);
  ctx.quadraticCurveTo(gx, gy - 352, gx + 128, gy - 330);
  ctx.lineTo(gx + 118, gy - 330);
  ctx.quadraticCurveTo(gx, gy - 344, gx - 118, gy - 330);
  ctx.closePath();
  ctx.fill();
}

function drawLantern(ctx, x, t, phase) {
  const sway = Math.sin(t * 1.1 + phase) * 6;
  const topY = 470;
  const cx = x + sway;
  const cy = topY + 52;
  ctx.strokeStyle = '#3a2a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 430);
  ctx.lineTo(cx, topY);
  ctx.stroke();
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 66);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 70, cy - 70, 140, 140);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 26, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(cx - 26, cy - 8, 52, 5);
  ctx.fillRect(cx - 26, cy + 6, 52, 5);
  ctx.fillStyle = '#7c1a1a';
  ctx.fillRect(cx - 8, cy - 38, 16, 6);
  ctx.fillRect(cx - 8, cy + 32, 16, 6);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('祭', cx, cy + 1);
}

function drawRooftop(ctx) {
  const gy = STAGE.groundY;
  // Back parapet.
  ctx.fillStyle = '#241d33';
  ctx.fillRect(0, gy - 26, STAGE.width, 26);
  ctx.fillStyle = '#3a2f52';
  ctx.fillRect(0, gy - 30, STAGE.width, 5);
  // The tiled floor, in perspective rows.
  const floor = ctx.createLinearGradient(0, gy, 0, VIEW.h);
  floor.addColorStop(0, '#2c2540');
  floor.addColorStop(1, '#171226');
  ctx.fillStyle = floor;
  ctx.fillRect(0, gy, STAGE.width, VIEW.h - gy);
  ctx.strokeStyle = 'rgba(120, 100, 160, 0.25)';
  ctx.lineWidth = 1;
  for (let r = 0; r < 4; r++) {
    const y = gy + 8 + r * 34;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE.width, y);
    ctx.stroke();
  }
  for (let x = 0; x <= STAGE.width; x += 85) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x - 30, VIEW.h);
    ctx.stroke();
  }
  // Warm rim light along the floor's front edge.
  ctx.fillStyle = 'rgba(255, 122, 26, 0.18)';
  ctx.fillRect(0, gy - 2, STAGE.width, 3);
}

// ---------------------------------------------------------------- the fighters

function drawFighter(ctx, f, t) {
  const cfg = f.cfg;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + (f.id === 'kai' ? 0 : 2)) * 2.5 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - bob + crouch * 0.4);
  ctx.scale(f.facing, 1);

  if (f.state === 'ko') {
    // Laid out flat on the rooftop, head toward the winner.
    const dir = f.facing;
    ctx.fillStyle = '#1c1a26';
    ctx.fillRect(-46 * dir, -14, 78 * dir, 13);
    ctx.fillStyle = cfg.color;
    rr(ctx, -40 * dir, -32, 72 * dir, 24, 8);
    ctx.fill();
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(40 * dir, -22, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cfg.hair;
    ctx.beginPath();
    ctx.arc(38 * dir, -26, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-30 * dir, -26);
    ctx.lineTo(-44 * dir, -10);
    ctx.stroke();
    if (f.flash > 0) {
      ctx.globalAlpha = Math.min(0.4, f.flash / 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-48, -36, 96, 36);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    return;
  }

  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle) : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'punch' || f.state === 'kick' ? 0.14 : 0.04;
  ctx.rotate(lean);

  // Legs.
  ctx.strokeStyle = '#1c1a26';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  const legSwing = f.state === 'walk' ? walkSwing * 16 : f.state === 'jump' ? -14 : 0;
  ctx.beginPath();
  ctx.moveTo(-4, -72);
  ctx.lineTo(-10 + legSwing, 0);
  ctx.moveTo(6, -72);
  ctx.lineTo(12 - legSwing, 0);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = cfg.color;
  rr(ctx, -24, -128, 48, 62, 10);
  ctx.fill();
  ctx.fillStyle = cfg.dark;
  ctx.fillRect(-24, -74, 48, 8);

  // Belt.
  ctx.fillStyle = '#f5e9d0';
  ctx.fillRect(-25, -80, 50, 8);

  // Head.
  ctx.fillStyle = cfg.skin;
  ctx.beginPath();
  ctx.arc(2, -146, 17, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = cfg.hair;
  ctx.beginPath();
  ctx.arc(0, -150, 17, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  if (f.id === 'kai') {
    ctx.beginPath();
    ctx.moveTo(-14, -158);
    ctx.lineTo(-22, -176);
    ctx.lineTo(-6, -164);
    ctx.moveTo(14, -158);
    ctx.lineTo(24, -174);
    ctx.lineTo(8, -162);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-16, -152);
    ctx.lineTo(-20, -120);
    ctx.lineTo(-8, -148);
    ctx.fill();
  }
  // Headband / band.
  ctx.fillStyle = cfg.accent;
  ctx.fillRect(-15, -156, 34, 5);

  // KAI's scarf, streaming behind; RIN's shoulder pads.
  if (f.id === 'kai') {
    const wave = Math.sin(t * 6) * 5;
    ctx.strokeStyle = cfg.accent;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-18, -132);
    ctx.quadraticCurveTo(-52, -128 + wave, -74, -118 + wave * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, -124);
    ctx.quadraticCurveTo(-44, -116 + wave, -58, -104 + wave);
    ctx.stroke();
  } else {
    ctx.fillStyle = cfg.accent;
    ctx.beginPath();
    ctx.arc(-16, -124, 11, 0, Math.PI * 2);
    ctx.arc(16, -124, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(-18, -127, 4, 0, Math.PI * 2);
    ctx.arc(14, -127, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms by pose.
  ctx.lineCap = 'round';
  if (f.state === 'punch') {
    // Front arm driven straight out, rear arm cocked.
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(14, -118);
    ctx.lineTo(52, -118);
    ctx.stroke();
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(56, -118, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cfg.dark;
    ctx.beginPath();
    ctx.moveTo(-12, -116);
    ctx.lineTo(-26, -96);
    ctx.stroke();
  } else if (f.state === 'kick') {
    // Front leg driven out high, arms braced back.
    ctx.strokeStyle = '#1c1a26';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(4, -72);
    ctx.lineTo(58, -92);
    ctx.stroke();
    ctx.fillStyle = '#241d2e';
    ctx.beginPath();
    ctx.ellipse(64, -94, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(12, -120);
    ctx.lineTo(-14, -108);
    ctx.moveTo(-10, -120);
    ctx.lineTo(-30, -132);
    ctx.stroke();
  } else if (f.state === 'block') {
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(12, -120);
    ctx.lineTo(30, -96);
    ctx.moveTo(-8, -120);
    ctx.lineTo(26, -116);
    ctx.stroke();
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(31, -95, 8, 0, Math.PI * 2);
    ctx.arc(27, -117, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'hit') {
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(10, -120);
    ctx.lineTo(-16, -140);
    ctx.moveTo(-10, -118);
    ctx.lineTo(-30, -100);
    ctx.stroke();
  } else if (f.state === 'win') {
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(12, -120);
    ctx.lineTo(30, -168);
    ctx.stroke();
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(31, -172, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cfg.dark;
    ctx.beginPath();
    ctx.moveTo(-10, -118);
    ctx.lineTo(-24, -96);
    ctx.stroke();
  } else {
    // Idle / walk / jump guard: fists up, ready.
    const guard = f.state === 'walk' ? walkSwing * 3 : Math.sin(t * 3) * 2;
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(12, -120);
    ctx.lineTo(26, -104 + guard);
    ctx.moveTo(-10, -120);
    ctx.lineTo(-2, -100 - guard);
    ctx.stroke();
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(27, -103 + guard, 8, 0, Math.PI * 2);
    ctx.arc(-1, -99 - guard, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hit flash: a brief pale sheet over the torso, never hiding the fighter.
  if (f.flash > 0) {
    ctx.globalAlpha = Math.min(0.4, f.flash / 5);
    ctx.fillStyle = '#ffffff';
    rr(ctx, -24, -130, 48, 58, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// ---------------------------------------------------------------- HUD + text

function bar(ctx, x, y, w, h, frac, ghost, flip, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  if (flip) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 14, y + h);
    ctx.lineTo(x + 14, y + h);
  } else {
    ctx.moveTo(x + 14, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 14, y + h);
    ctx.lineTo(x, y + h);
  }
  ctx.closePath();
  ctx.fill();
  const gw = Math.max(0, w * ghost);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(flip ? x + w - gw : x, y + 3, gw, h - 6);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23f');
  ctx.fillStyle = grad;
  ctx.fillRect(flip ? x + w - fw : x, y + 3, fw, h - 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function pip(ctx, x, y, won, color) {
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = won ? color : 'rgba(0,0,0,0.5)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHUD(ctx, w) {
  const [a, b] = w.fighters;
  const top = 26;
  ctx.textBaseline = 'alphabetic';

  // KAI's bar (left), RIN's bar (right).
  bar(ctx, 40, top, 480, 26, a.hp / 100, a.displayHp / 100, false, '#ff7a1a');
  bar(ctx, 760, top, 480, 26, b.hp / 100, b.displayHp / 100, true, '#3fa7ff');

  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 6;
  ctx.fillText('KAI', 44, top + 58);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd9b0';
  ctx.fillText('the Ember Fist', 118, top + 58);
  ctx.textAlign = 'right';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('RIN', 1236, top + 58);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('the Frost Blade', 1162, top + 58);
  ctx.shadowBlur = 0;

  // Round pips.
  pip(ctx, 52, top + 78, a.roundsWon >= 1, '#ff7a1a');
  pip(ctx, 76, top + 78, a.roundsWon >= 2, '#ff7a1a');
  pip(ctx, 1228, top + 78, b.roundsWon >= 1, '#3fa7ff');
  pip(ctx, 1204, top + 78, b.roundsWon >= 2, '#3fa7ff');

  // The clock.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, top + 22, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = w.timer <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, Math.ceil(w.timer))), 640, top + 24);
  ctx.textBaseline = 'alphabetic';

  // Centre banner text (ROUND 1, FIGHT!, K.O.! ...).
  if (w.banner) {
    const scale = w.banner.scale ?? 1;
    ctx.save();
    ctx.translate(640, 330);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = `900 ${w.banner.big ? 120 : 84}px "Trebuchet MS", sans-serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = w.banner.color || '#ffffff';
    ctx.fillText(w.banner.text, 0, 0);
    if (w.banner.sub) {
      ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffe9c4';
      ctx.fillText(w.banner.sub, 0, 52);
    }
    ctx.restore();
  }
}

function drawTitle(ctx, w, t) {
  ctx.fillStyle = 'rgba(5, 5, 18, 0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 110px "Trebuchet MS", sans-serif';
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('KAI the Ember Fist  ×  RIN the Frost Blade', 640, 262);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('A two-player duel on a night rooftop — best of 3 rounds, 60 seconds each.', 640, 300);

  // Controls card.
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 300, 350, 680, 190, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ff9a4d';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1 — KAI', 340, 396);
  ctx.fillStyle = '#7cc4ff';
  ctx.fillText('P2 — RIN', 700, 396);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillText('A / D — move', 340, 430);
  ctx.fillText('W — jump    S — block', 340, 458);
  ctx.fillText('F — punch    G — kick', 340, 486);
  ctx.fillText('← / → — move', 700, 430);
  ctx.fillText('↑ — jump    ↓ — block', 700, 458);
  ctx.fillText('K — punch    L — kick', 700, 486);

  const blink = 0.55 + 0.45 * Math.sin(t * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO FIGHT', 640, 620);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9a90b8';
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('P pauses · R restarts · the demo fighters spar behind this screen', 640, 660);
}

function drawWin(ctx, w) {
  ctx.fillStyle = 'rgba(5, 5, 18, 0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const winner = w.fighters[0].roundsWon >= 2 ? w.fighters[0] : w.fighters[1];
  const loser = winner === w.fighters[0] ? w.fighters[1] : w.fighters[0];
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = winner.cfg.color;
  ctx.font = '900 104px "Trebuchet MS", sans-serif';
  ctx.fillText(`${winner.name} WINS!`, 640, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px "Trebuchet MS", sans-serif';
  ctx.fillText(`takes the match ${winner.roundsWon}–${loser.roundsWon}`, 640, 356);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('Press R or SPACE to fight again', 640, 420);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 5, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px "Trebuchet MS", sans-serif';
  ctx.fillText('PAUSED', 640, 400);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('Press P to resume', 640, 448);
}

// ---------------------------------------------------------------- effects

function drawEffects(ctx, w) {
  // Hit sparks: bright starbursts with a hot core.
  for (const p of w.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.big ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
    ctx.stroke();
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.big ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Floating damage numbers.
  for (const n of w.numbers) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, n.life / n.max);
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
    ctx.restore();
  }
  // Rising embers over the rooftop.
  ctx.fillStyle = '#ffb347';
  for (let i = 0; i < 24; i++) {
    const ex = hash2(i, 21) * STAGE.width;
    const rise = ((w.t * 14 + i * 67) % 800);
    ctx.globalAlpha = 0.25 + 0.35 * Math.sin((rise / 800) * Math.PI);
    ctx.fillRect(ex, 800 - rise, 3, 3);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- the frame

export function drawFrame(ctx, w) {
  const t = w.t;
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);

  // Camera: 1.25x zoom tracking the fighters' midpoint, with shake on hits.
  // The visible world window is 1024 x 640, so the camera looks at world
  // y 160..800 — the rooftop floor (y 668) lands on screen at y 635.
  const mid = (w.fighters[0].x + w.fighters[1].x) / 2;
  const viewW = VIEW.w / w.camera.zoom;
  const camX = Math.max(0, Math.min(STAGE.width - viewW, mid - viewW / 2));
  const camY = 160;
  const shakeX = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 10 : 0;
  const shakeY = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 6 : 0;

  drawSky(ctx, t);
  drawCity(ctx);

  ctx.save();
  ctx.translate(shakeX, shakeY);
  ctx.scale(w.camera.zoom, w.camera.zoom);
  ctx.translate(-camX, -camY);
  drawTorii(ctx);
  drawLantern(ctx, 480, t, 0);
  drawLantern(ctx, 1220, t, 2.1);
  drawRooftop(ctx);
  for (const f of w.fighters) drawFighter(ctx, f, t);
  drawEffects(ctx, w);
  ctx.restore();

  // KO red flash over everything.
  if (w.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 20, ${Math.min(0.4, w.flash / 60)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  if (w.phase === 'title') {
    drawTitle(ctx, w, t);
  } else if (w.phase === 'over') {
    drawHUD(ctx, w);
    drawWin(ctx, w);
  } else {
    drawHUD(ctx, w);
  }
  if (w.phase === 'paused') drawPaused(ctx);
}
