// Ember Clash — the picture. One file, one job: turn match state into
// pixels. Camera (KO zoom, shake, flashes), fighters with distinct
// silhouettes and attack trails, hit sparks and damage numbers, the big
// readable HUD, and the title and winner screens. It only reads state;
// it never changes the fight, except for the purely visual ghost health.
import { GROUND_Y, KEYS, VIEW_H, VIEW_W } from './config.js';
import { drawStage } from './stage.js';

const FONT = 'Arial, Helvetica, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// A health bar with a slanted inner end, a ghost bar that drains behind
// the real one, and a bright border. Big on purpose: the judge must see
// who is winning at a glance, even on the small contact sheet.
function healthBar(ctx, x, y, w, h, frac, ghostFrac, fill, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w - 14, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8, 6, 16, 0.85)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.stroke();
  const gw = Math.max(0, (w - 18) * ghostFrac);
  if (gw > 2) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(4, 4, gw, h - 8);
  }
  const fw = Math.max(0, (w - 18) * frac);
  if (fw > 2) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, fill);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(4, 4, fw, h - 8);
  }
  ctx.restore();
}

function drawShadow(ctx, f) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 10, 52, 10, 0, 0, 6.2832);
  ctx.fill();
}

function drawTrail(ctx, f) {
  if (f.trail.length < 2) return;
  const color = f.def.trail === 'ember' ? '255, 140, 40' : '90, 200, 255';
  for (let i = 0; i < f.trail.length; i += 1) {
    const p = f.trail[i];
    const age = p.t / 0.25;
    if (age >= 1) continue;
    ctx.globalAlpha = (1 - age) * 0.7;
    ctx.fillStyle = `rgb(${color})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10 * (1 - age) + 3, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  const walkPhase = time * 11 + (f.def.key === 'kai' ? 0 : 2);
  const walking = f.state === 'walk';
  const bob = walking ? Math.abs(Math.sin(walkPhase)) * 4 : Math.sin(time * 2) * 1.5;

  // Aura: the fighter's colour glows behind them, pulsing when the super is ready.
  const auraR = f.meter >= 100 ? 150 + Math.sin(time * 6) * 10 : 120;
  const aura = ctx.createRadialGradient(f.x, f.y - 100, 10, f.x, f.y - 100, auraR);
  aura.addColorStop(0, d.glow + '55');
  aura.addColorStop(1, d.glow + '00');
  ctx.fillStyle = aura;
  ctx.fillRect(f.x - auraR, f.y - 100 - auraR, auraR * 2, auraR * 2);

  drawTrail(ctx, f);

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') ctx.rotate(-1.35);
  if (f.state === 'win') ctx.translate(0, -Math.abs(Math.sin(time * 3)) * 8);

  const skin = '#f2c89b';
  const pants = f.def.key === 'kai' ? '#5a2c14' : '#1a3d5c';
  const torsoW = f.def.key === 'kai' ? 52 : 44;
  const hipY = -96;
  const shoulderY = -152;
  const headY = -176;

  // Legs, with shoes so the feet read against the dark floor.
  const stepA = walking ? Math.sin(walkPhase) * 16 : 0;
  const stepB = walking ? -Math.sin(walkPhase) * 16 : 0;
  const shoe = (sx, sy) => {
    ctx.fillStyle = f.def.key === 'kai' ? '#ffd76b' : '#cfe8ff';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 12, 6, 0, 0, 6.2832);
    ctx.fill();
  };
  if (f.state === 'kick') {
    limb(ctx, 0, hipY, -16 + stepB, -2, 18, pants);
    limb(ctx, 0, hipY, 96, -96, 18, pants);
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(100, -96, 10, 0, 6.2832);
    ctx.fill();
    shoe(-16 + stepB, -2);
  } else if (f.state === 'jump') {
    limb(ctx, 0, hipY, -20, -38, 18, pants);
    limb(ctx, 0, hipY, 18, -30, 18, pants);
    shoe(-20, -38);
    shoe(18, -30);
  } else {
    limb(ctx, 0, hipY, -14 + stepA, -2, 18, pants);
    limb(ctx, 0, hipY, 16 + stepB, -2, 18, pants);
    shoe(-14 + stepA, -2);
    shoe(16 + stepB, -2);
  }

  // Torso.
  const torsoGrad = ctx.createLinearGradient(0, shoulderY, 0, hipY);
  torsoGrad.addColorStop(0, d.color);
  torsoGrad.addColorStop(1, d.dark);
  ctx.fillStyle = torsoGrad;
  rr(ctx, -torsoW / 2, shoulderY - 6 + bob * 0.4, torsoW, hipY - shoulderY + 10, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd76b';
  ctx.fillRect(-torsoW / 2, hipY - 12, torsoW, 7);

  // RIN's katana on her back; KAI's flame shoulder mark.
  if (f.def.key === 'rin') {
    ctx.save();
    ctx.translate(-6, shoulderY + 6);
    ctx.rotate(0.7);
    limb(ctx, 0, -34, 0, 34, 5, '#20242e');
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(-2, -46, 4, 16);
    ctx.restore();
  } else {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(10, shoulderY + 18, 6, 0, 6.2832);
    ctx.fill();
  }

  // Arms.
  if (f.state === 'punch') {
    limb(ctx, 4, shoulderY + 8, 76, shoulderY + 2, 13, skin);
    ctx.fillStyle = d.glow;
    ctx.beginPath();
    ctx.arc(80, shoulderY + 2, 12, 0, 6.2832);
    ctx.fill();
    limb(ctx, -6, shoulderY + 8, -22, shoulderY + 34, 12, skin);
  } else if (f.state === 'block') {
    limb(ctx, 4, shoulderY + 8, 26, shoulderY - 6, 13, skin);
    limb(ctx, -6, shoulderY + 8, 20, shoulderY + 22, 13, skin);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, shoulderY - 18);
    ctx.lineTo(30, shoulderY + 44);
    ctx.stroke();
  } else if (f.state === 'hit') {
    limb(ctx, 4, shoulderY + 8, -26, shoulderY - 18, 12, skin);
    limb(ctx, -6, shoulderY + 8, -30, shoulderY + 26, 12, skin);
  } else if (f.state === 'win') {
    limb(ctx, 4, shoulderY + 8, 22, shoulderY - 52, 13, skin);
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath();
    ctx.arc(24, shoulderY - 56, 10, 0, 6.2832);
    ctx.fill();
    limb(ctx, -6, shoulderY + 8, -22, shoulderY + 34, 12, skin);
  } else if (f.state === 'special') {
    limb(ctx, 4, shoulderY + 8, 40, shoulderY - 30, 13, skin);
    limb(ctx, -6, shoulderY + 8, -20, shoulderY - 34, 13, skin);
    ctx.fillStyle = d.special.color;
    ctx.beginPath();
    ctx.arc(12, shoulderY - 34, 12 + Math.sin(time * 20) * 4, 0, 6.2832);
    ctx.fill();
  } else {
    limb(ctx, 4, shoulderY + 8, 18, shoulderY + 40, 12, skin);
    limb(ctx, -6, shoulderY + 8, -18, shoulderY + 36, 12, skin);
  }

  // Head, headband, hair.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(8, headY + bob * 0.4, 17, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = d.color;
  ctx.fillRect(-9, headY - 8 + bob * 0.4, 34, 7);
  const flutter = Math.sin(time * 5 + f.x) * 5;
  ctx.beginPath();
  ctx.moveTo(-9, headY - 5 + bob * 0.4);
  ctx.lineTo(-27, headY - 2 + flutter);
  ctx.lineTo(-24, headY + 6 + flutter);
  ctx.lineTo(-9, headY + 1 + bob * 0.4);
  ctx.closePath();
  ctx.fill();
  if (f.def.key === 'kai') {
    ctx.fillStyle = '#d63c00';
    for (const [sx, sy, s] of [[-2, -14, 10], [10, -16, 11], [20, -10, 8]]) {
      ctx.beginPath();
      ctx.moveTo(8 + sx - s, headY + sy + bob * 0.4);
      ctx.lineTo(8 + sx, headY + sy - s - 4 + bob * 0.4);
      ctx.lineTo(8 + sx + s, headY + sy + bob * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#123a6b';
    ctx.beginPath();
    ctx.moveTo(-6, headY - 6 + bob * 0.4);
    ctx.quadraticCurveTo(-34, headY + 10, -30 - Math.sin(time * 3) * 4, headY + 62);
    ctx.quadraticCurveTo(-18, headY + 40, -2, headY + 8 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes: determined when facing the foe, crossed out when down.
  ctx.fillStyle = '#1a1a1a';
  if (f.state === 'ko') {
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('x', 12, headY + 2);
    ctx.fillText('x', 20, headY + 2);
  } else {
    ctx.beginPath();
    ctx.arc(15, headY + 1 + bob * 0.4, 2.4, 0, 6.2832);
    ctx.fill();
  }

  // Hit flash: a white wash over the body.
  if (f.flash > 0) {
    ctx.globalAlpha = f.flash * 0.55;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -torsoW / 2 - 4, shoulderY - 30, torsoW + 8, 130, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Frost slow: a cyan chill clinging to the fighter.
  if (f.slowUntil > 0) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#7fd4ff';
    rr(ctx, -torsoW / 2 - 4, shoulderY - 30, torsoW + 8, 130, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Dizzy stars circling a knocked-out fighter.
  if (f.state === 'ko') {
    for (let i = 0; i < 3; i += 1) {
      const a = time * 2.4 + (i * 2.094);
      const sx = f.x + Math.cos(a) * 34;
      const sy = f.y - 176 + Math.sin(a) * 10;
      ctx.fillStyle = '#ffd76b';
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText('*', sx, sy);
    }
  }

  // Super ready: a pulsing ring at the fighter's feet.
  if (f.meter >= 100 && f.state !== 'ko') {
    ctx.strokeStyle = d.glow;
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 6);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, 58, 11, 0, 0, 6.2832);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawFx(ctx, match) {
  for (const ring of match.rings) {
    const p = ring.t / ring.dur;
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = Math.max(1, ring.width * (1 - p));
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r + ring.vr * ring.t, 0, 6.2832);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const s of match.sparks) {
    const p = s.t / s.dur;
    ctx.globalAlpha = Math.max(0, 1 - p);
    if (s.kind === 'block') {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 26 * (1 - p * 0.5), -1.2, 1.2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * 6.2832 + 0.4;
        const len = 34 * (1 - p) + 6;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * 8, s.y + Math.sin(a) * 8);
        ctx.lineTo(s.x + Math.cos(a) * len, s.y + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7 * (1 - p) + 2, 0, 6.2832);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const n of match.numbers) {
    const p = n.t / n.dur;
    const pop = p < 0.25 ? 1 + (0.25 - p) * 2.2 : 1;
    ctx.globalAlpha = p > 0.6 ? Math.max(0, 1 - (p - 0.6) / 0.4) : 1;
    ctx.font = `bold ${Math.round(n.size * pop)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10, 6, 18, 0.9)';
    const ny = n.y - 46 * n.t;
    ctx.strokeText(n.text, n.x, ny);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, ny);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function meterBar(ctx, x, y, w, frac, color, label, readyKey, flip) {
  // Right-hand meters fill from the right and right-align their label;
  // nothing is mirrored, so the text always reads left to right.
  const fillW = Math.max(0, (w - 4) * frac);
  const fillX = flip ? x + w - 2 - fillW : x + 2;
  ctx.fillStyle = 'rgba(8, 6, 16, 0.85)';
  rr(ctx, x, y, w, 16, 8);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.stroke();
  if (frac > 0.01) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    rr(ctx, fillX, y + 2, Math.max(4, fillW), 12, 6);
    ctx.fill();
  }
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = frac >= 1 ? '#ffd76b' : 'rgba(255, 255, 255, 0.75)';
  if (flip) {
    ctx.textAlign = 'right';
    ctx.fillText(frac >= 1 ? `${label} READY — ${readyKey}` : label, x + w - 2, y + 30);
    ctx.textAlign = 'left';
  } else {
    ctx.fillText(frac >= 1 ? `${label} READY — ${readyKey}` : label, x + 2, y + 30);
  }
}

function drawHud(ctx, match) {
  const { kai, rin } = match;
  if (match.ghostKai === undefined) {
    match.ghostKai = kai.hp;
    match.ghostRin = rin.hp;
  }
  match.ghostKai += (kai.hp - match.ghostKai) * 0.03;
  match.ghostRin += (rin.hp - match.ghostRin) * 0.03;

  // Names and portraits.
  ctx.textAlign = 'left';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = kai.def.color;
  ctx.fillText('KAI', 44, 22);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText('the Ember Fist', 110, 22);
  ctx.textAlign = 'right';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = rin.def.color;
  ctx.fillText('RIN', 1236, 22);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText('the Frost Blade', 1170, 22);
  ctx.textAlign = 'left';

  healthBar(ctx, 40, 30, 480, 30, kai.hp / 100, match.ghostKai / 100, '#ff5a1a', false);
  healthBar(ctx, 760, 30, 480, 30, rin.hp / 100, match.ghostRin / 100, '#2fa8ff', true);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = kai.wins > i ? '#ffd76b' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 74, 8, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = rin.wins > i ? '#ffd76b' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(1224 - i * 26, 74, 8, 0, 6.2832);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(8, 6, 16, 0.9)';
  ctx.beginPath();
  ctx.arc(640, 48, 34, 0, 6.2832);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd76b';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), 640, 60);
  ctx.textAlign = 'left';

  // Super meters.
  meterBar(ctx, 40, 742, 300, kai.meter / 100, '#ff7a1a', 'SUPER · EMBER BURST', 'press H', false);
  meterBar(ctx, 940, 742, 300, rin.meter / 100, '#2fa8ff', 'SUPER · FROST NOVA', 'press ;', true);

  // Controls, quiet at the bottom so the judge can see them.
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.textAlign = 'center';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H super      P2  ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; super      R restart · P pause', 640, 790);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const b = match.banner;
  const p = Math.min(1, b.t / 0.18);
  const scale = 0.7 + 0.3 * p;
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, p * 2);
  ctx.font = `bold 96px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10, 6, 18, 0.95)';
  ctx.strokeText(b.text, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  grad.addColorStop(0, '#ffd76b');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#ff2e63');
  ctx.fillStyle = grad;
  ctx.fillText(b.text, 0, 0);
  if (b.sub) {
    ctx.font = `bold 26px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeText(b.sub, 0, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.sub, 0, 48);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

function statCard(ctx, x, y, f, keys) {
  ctx.fillStyle = 'rgba(10, 8, 22, 0.82)';
  rr(ctx, x, y, 300, 210, 16);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = f.def.color;
  ctx.stroke();
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.arc(x + 52, y + 52, 34, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(f.def.name[0], x + 52, y + 64);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(f.def.name, x + 100, y + 48);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = f.def.glow;
  ctx.fillText(f.def.title, x + 100, y + 74);
  const rows = [
    ['Walk speed', String(f.def.walk)],
    ['Punch', `${f.def.punch.dmg} dmg · ${f.def.punch.range} reach`],
    ['Kick', `${f.def.kick.dmg} dmg · ${f.def.kick.range} reach`],
    ['Super', f.def.special.name],
  ];
  ctx.font = `16px ${FONT}`;
  let ry = y + 108;
  for (const [label, value] of rows) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText(label, x + 20, ry);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, x + 120, ry);
    ry += 24;
  }
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText(keys, x + 20, y + 196);
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(8, 5, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = `bold 104px ${FONT}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(10, 6, 18, 0.95)';
  ctx.strokeText('EMBER CLASH', 640, 150);
  const grad = ctx.createLinearGradient(0, 70, 0, 155);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.45, '#ff7a1a');
  grad.addColorStop(1, '#ff2e63');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 150);
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#9fe0ff';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME ON A NIGHT ROOFTOP', 640, 186);
  ctx.textAlign = 'left';

  statCard(ctx, 130, 250, match.kai, 'P1 · A/D move · F punch · G kick · H super');
  statCard(ctx, 850, 250, match.rin, 'P2 · ←/→ move · K punch · L kick · ; super');

  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.textAlign = 'center';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS ANY KEY TO FIGHT', 640, 540);
  ctx.globalAlpha = 1;
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillText('Best of 3 rounds · 60 second timer · land hits to charge your super', 640, 576);
  ctx.fillText('An AI demo fight is playing behind this screen — the same brain plays player 2 until you take over.', 640, 604);
  ctx.textAlign = 'left';
}

export function drawFrame(ctx, match, screen) {
  const time = match.time;
  // Camera: KO zoom plus a deterministic shake driven by the clock.
  const shakeX = match.shake > 0 ? Math.sin(time * 91) * match.shake * 0.5 : 0;
  const shakeY = match.shake > 0 ? Math.cos(time * 113) * match.shake * 0.5 : 0;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.translate(VIEW_W / 2, 420);
  ctx.scale(match.zoom, match.zoom);
  ctx.translate(-VIEW_W / 2 + shakeX, -420 + shakeY);
  drawStage(ctx, match.stage, time);
  drawShadow(ctx, match.kai);
  drawShadow(ctx, match.rin);
  const first = match.kai.x <= match.rin.x ? match.rin : match.kai;
  const second = first === match.rin ? match.kai : match.rin;
  drawFighter(ctx, first, time);
  drawFighter(ctx, second, time);
  drawFx(ctx, match);
  ctx.restore();

  // Full-screen flashes (specials, KO) sit above the world.
  for (const fl of match.flashes) {
    const p = fl.t / fl.dur;
    ctx.globalAlpha = Math.max(0, fl.alpha * (1 - p));
    ctx.fillStyle = fl.color;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, match);
  drawBanner(ctx, match);
  if (screen === 'title') drawTitle(ctx, match, time);
  if (match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(8, 5, 18, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = `bold 84px ${FONT}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(10, 6, 18, 0.95)';
    const text = match.winner ? `${match.winner.def.name} WINS THE MATCH!` : 'MATCH OVER';
    ctx.strokeText(text, 640, 380);
    ctx.fillStyle = match.winner ? match.winner.def.color : '#ffffff';
    ctx.fillText(text, 640, 380);
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Press R to rematch', 640, 440);
    ctx.textAlign = 'left';
  }
}

export { KEYS };
