// Rendering: fighters (distinct silhouettes), HUD, hit effects, super flash,
// KO banner, and the title cover. Everything is canvas vector art.
import { VIEW_W, VIEW_H, FLOOR_Y } from './config.js';

// ---- fighters ----

export function drawFighter(ctx, f, t) {
  const c = f.cfg;
  const x = f.x, y = f.y;
  const h = c.height, w = c.width;
  const facing = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 2.4 + (f.id === 'kai' ? 0 : 2)) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const lean = f.state === 'punch' ? 8 * facing : f.state === 'kick' ? 12 * facing : 0;
  const hitFlash = f.state === 'hit' && Math.floor(t * 24) % 2 === 0;
  const down = f.state === 'ko';

  ctx.save();
  ctx.translate(x, y + bob + (down ? 0 : 0));
  if (down) {
    // Lying flat, head toward the winner.
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI / 2 * facing);
  }
  ctx.scale(facing, 1);

  const body = hitFlash ? '#ffffff' : c.color;
  const dark = hitFlash ? '#dddddd' : c.dark;
  const skin = hitFlash ? '#ffffff' : '#f2c89b';
  const pants = f.id === 'kai' ? '#5a2d12' : '#12294d';
  const shoe = f.id === 'kai' ? '#ffd23e' : '#bfe6ff';

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.62, 9, 0, 0, 6.29);
  ctx.fill();

  // Legs.
  const legSwing = f.state === 'walk' ? walkSwing : 0;
  ctx.fillStyle = pants;
  ctx.fillRect(-w * 0.32 + legSwing, -h * 0.42 - crouch, w * 0.24, h * 0.42 + crouch);
  ctx.fillRect(w * 0.08 - legSwing, -h * 0.42 - crouch, w * 0.24, h * 0.42 + crouch);
  // Shoes.
  ctx.fillStyle = shoe;
  ctx.fillRect(-w * 0.36 + legSwing, -6 - crouch, w * 0.3, 9);
  ctx.fillRect(w * 0.06 - legSwing, -6 - crouch, w * 0.3, 9);

  // Torso — KAI broad, RIN slim.
  const torsoW = f.id === 'kai' ? w * 0.78 : w * 0.6;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2 + lean * 0.4, -h * 0.86 - crouch, torsoW, h * 0.46, 10);
  ctx.fill();
  // Chest mark: flame for KAI, snowflake for RIN.
  ctx.fillStyle = dark;
  if (f.id === 'kai') {
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.78);
    ctx.lineTo(9, -h * 0.62); ctx.lineTo(3, -h * 0.62);
    ctx.lineTo(10, -h * 0.5); ctx.lineTo(-8, -h * 0.5);
    ctx.lineTo(-2, -h * 0.62); ctx.lineTo(-9, -h * 0.62);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillRect(-2, -h * 0.78, 4, h * 0.2);
    ctx.fillRect(-9, -h * 0.7, 18, 4);
    ctx.save();
    ctx.translate(0, -h * 0.68); ctx.rotate(0.6);
    ctx.fillRect(-9, -2, 18, 4);
    ctx.restore();
  }

  // Arms.
  const armSwing = f.state === 'walk' ? -walkSwing * 0.7 : 0;
  ctx.fillStyle = skin;
  if (f.state === 'punch') {
    // Extended glowing fist.
    ctx.fillStyle = body;
    ctx.fillRect(0, -h * 0.78, 52, 14);
    ctx.fillStyle = c.glow;
    ctx.beginPath(); ctx.arc(56, -h * 0.78 + 7, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = skin;
    ctx.fillRect(-torsoW / 2 - 6, -h * 0.7, 12, 26);
  } else if (f.state === 'kick') {
    ctx.fillStyle = pants;
    ctx.fillRect(-2, -h * 0.5, 62, 13);
    ctx.fillStyle = shoe;
    ctx.fillRect(56, -h * 0.5, 16, 13);
    ctx.fillStyle = skin;
    ctx.fillRect(-torsoW / 2 - 6, -h * 0.7, 12, 26);
  } else if (f.state === 'super') {
    ctx.fillStyle = c.glow;
    ctx.beginPath(); ctx.arc(0, -h * 0.55, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = body;
    ctx.fillRect(-torsoW / 2 - 8, -h * 0.78, 14, 30);
    ctx.fillRect(torsoW / 2 - 6, -h * 0.78, 14, 30);
  } else {
    ctx.fillRect(-torsoW / 2 - 8 + armSwing, -h * 0.8, 13, 34);
    ctx.fillRect(torsoW / 2 - 5 - armSwing, -h * 0.8, 13, 34);
  }
  // Block guard.
  if (f.state === 'block') {
    ctx.strokeStyle = c.glow;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(torsoW / 2 + 12, -h * 0.6, 22, -1.2, 1.2); ctx.stroke();
  }

  // Head.
  const hy = -h * 0.94 - crouch;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(4, hy, 17, 0, 6.29); ctx.fill();
  // Headband.
  ctx.fillStyle = body;
  ctx.fillRect(-14, hy - 14, 38, 7);
  ctx.fillRect(20, hy - 14, 14, 5);
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(10, hy - 4, 5, 5);
  // Hair: KAI spiky, RIN ponytail + katana on back.
  if (f.id === 'kai') {
    ctx.fillStyle = '#ff5a00';
    ctx.beginPath();
    ctx.moveTo(-14, hy - 10);
    ctx.lineTo(-22, hy - 30); ctx.lineTo(-8, hy - 20);
    ctx.lineTo(-4, hy - 34); ctx.lineTo(6, hy - 20);
    ctx.lineTo(14, hy - 30); ctx.lineTo(18, hy - 12);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#16233d';
    ctx.beginPath(); ctx.arc(0, hy - 6, 18, Math.PI, 0); ctx.fill();
    ctx.fillRect(-20, hy - 4, 7, 34);
    ctx.fillStyle = '#3fa9ff';
    ctx.beginPath(); ctx.arc(-17, hy + 28, 5, 0, 6.29); ctx.fill();
    // Katana on the back.
    ctx.strokeStyle = '#d7e6ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-16, -h * 0.5); ctx.lineTo(14, -h * 0.95); ctx.stroke();
    ctx.strokeStyle = '#8e1f1f';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-16, -h * 0.5); ctx.lineTo(-10, -h * 0.58); ctx.stroke();
  }

  // Dizzy stars when KO.
  if (down) {
    ctx.fillStyle = '#ffe66b';
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1;
      const sx = Math.cos(a) * 26;
      const sy = -h - 18 + Math.sin(a) * 8;
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(a);
      ctx.fillRect(-5, -1.5, 10, 3);
      ctx.fillRect(-1.5, -5, 3, 10);
      ctx.restore();
    }
  }
  ctx.restore();

  // Attack trails.
  for (const tr of f.trail) {
    const a = Math.max(0, tr.life / 0.22);
    ctx.save();
    ctx.globalAlpha = a;
    if (tr.kind === 'ember') {
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 5 + a * 4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 2.5, 0, 6.29); ctx.fill();
    } else {
      ctx.strokeStyle = '#a8d8ff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tr.x - 14, tr.y); ctx.lineTo(tr.x + 14, tr.y - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tr.x - 10, tr.y + 6); ctx.lineTo(tr.x + 10, tr.y + 2); ctx.stroke();
    }
    ctx.restore();
  }
}

// ---- HUD ----

function trapezoidBar(ctx, x, y, w, h, flip, fill, ghostFill, border) {
  ctx.save();
  ctx.beginPath();
  if (flip) {
    ctx.moveTo(x + 14, y); ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 14, y + h); ctx.lineTo(x, y + h);
  } else {
    ctx.moveTo(x, y); ctx.lineTo(x + w - 14, y);
    ctx.lineTo(x + w, y + h); ctx.lineTo(x + 14, y + h);
  }
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#0d0a1a';
  ctx.fillRect(x, y, w, h);
  if (ghostFill > 0) {
    ctx.fillStyle = '#ff5a5a';
    const gw = w * ghostFill;
    if (flip) ctx.fillRect(x + w - gw, y, gw, h);
    else ctx.fillRect(x, y, gw, h);
  }
  if (fill > 0) {
    const fw = w * fill;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (flip) {
      grad.addColorStop(0, '#7ec8ff'); grad.addColorStop(1, '#2f7fe0');
      ctx.fillStyle = grad;
      ctx.fillRect(x + w - fw, y, fw, h);
    } else {
      grad.addColorStop(0, '#ff5a00'); grad.addColorStop(1, '#ffb347');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, fw, h);
    }
  }
  ctx.restore();
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (flip) {
    ctx.moveTo(x + 14, y); ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 14, y + h); ctx.lineTo(x, y + h);
  } else {
    ctx.moveTo(x, y); ctx.lineTo(x + w - 14, y);
    ctx.lineTo(x + w, y + h); ctx.lineTo(x + 14, y + h);
  }
  ctx.closePath();
  ctx.stroke();
}

export function drawHUD(ctx, p1, p2, round, wins, timer, flashT) {
  // Health bars.
  trapezoidBar(ctx, 36, 34, 470, 30, false, p1.hp / 100, p1.ghost / 100, '#ffffff');
  trapezoidBar(ctx, 774, 34, 470, 30, true, p2.hp / 100, p2.ghost / 100, '#ffffff');

  ctx.font = '900 30px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff7a1a';
  ctx.fillText('KAI', 40, 26);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#ffd9b0';
  ctx.fillText('the Ember Fist', 104, 24);
  ctx.textAlign = 'right';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillStyle = '#3fa9ff';
  ctx.fillText('RIN', 1240, 26);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('the Frost Blade', 1176, 24);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = wins.p1 > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(52 + i * 26, 78, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = wins.p2 > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1228 - i * 26, 78, 9, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.arc(52 + i * 26, 78, 9, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(1228 - i * 26, 78, 9, 0, 6.29); ctx.stroke();
  }

  // Centre timer — big, gold ring.
  ctx.fillStyle = 'rgba(10,6,26,0.75)';
  ctx.beginPath(); ctx.arc(640, 52, 38, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 52, 38, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 65);

  // Super meters, bottom corners.
  drawSuperMeter(ctx, 36, 736, p1, false);
  drawSuperMeter(ctx, 864, 736, p2, true);

  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H super      P2  ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; super      R restart · P pause', 640, 788);
}

function drawSuperMeter(ctx, x, y, f, flip) {
  const w = 380, h = 16;
  const ready = f.meter >= 100;
  ctx.fillStyle = 'rgba(10,6,26,0.8)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  if (f.meter > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (f.id === 'kai') { grad.addColorStop(0, '#ff5a00'); grad.addColorStop(1, '#ffd23e'); }
    else { grad.addColorStop(0, '#1c5fae'); grad.addColorStop(1, '#a8d8ff'); }
    ctx.fillStyle = grad;
    const fw = w * (f.meter / 100);
    ctx.beginPath(); ctx.roundRect(flip ? x + w - fw : x, y, fw, h, 8); ctx.fill();
  }
  ctx.strokeStyle = ready ? '#ffd23e' : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = ready ? 3 : 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
  ctx.font = ready ? '900 15px Arial, sans-serif' : '700 13px Arial, sans-serif';
  ctx.fillStyle = ready ? '#ffd23e' : 'rgba(255,255,255,0.8)';
  ctx.textAlign = flip ? 'right' : 'left';
  const label = `SUPER · ${f.cfg.superName}${ready ? ` READY — press ${f.cfg.superKey}` : ''}`;
  ctx.fillText(label, flip ? x + w : x, y - 6);
}

// ---- effects ----

export function drawEffects(ctx, fx, t) {
  for (const e of fx.rings) {
    const p = 1 - e.life / e.max;
    ctx.save();
    ctx.globalAlpha = Math.max(0, e.life / e.max) * 0.9;
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 5 + 10 * (1 - p);
    ctx.beginPath(); ctx.arc(e.x, e.y, 20 + p * e.r, 0, 6.29); ctx.stroke();
    ctx.globalAlpha = Math.max(0, e.life / e.max) * 0.35;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(e.x, e.y, 30 + p * e.r * 0.7, 0, 6.29); ctx.stroke();
    ctx.restore();
  }
  for (const s of fx.sparks) {
    const a = Math.max(0, s.life / s.max);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot + t * 6);
    ctx.fillRect(-s.size / 2, -s.size / 6, s.size, s.size / 3);
    ctx.fillRect(-s.size / 6, -s.size / 2, s.size / 3, s.size);
    ctx.restore();
  }
  for (const d of fx.numbers) {
    const a = Math.max(0, d.life / d.max);
    const rise = (1 - d.life / d.max) * 46;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 ${d.size}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(20,8,0,0.9)';
    ctx.strokeText(String(d.value), d.x, d.y - rise);
    ctx.fillStyle = d.color;
    ctx.fillText(String(d.value), d.x, d.y - rise);
    ctx.restore();
  }
}

export function drawFlash(ctx, flash) {
  if (flash.t <= 0) return;
  const a = Math.max(0, flash.t / flash.max) * 0.5;
  ctx.fillStyle = flash.color;
  ctx.globalAlpha = a;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.globalAlpha = 1;
}

export function drawBanner(ctx, text, sub, t) {
  const scale = 1 + 0.08 * Math.sin(t * 6);
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.font = '900 110px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(20,8,0,0.95)';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -80, 0, 20);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#ff2e2e');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  ctx.restore();
  if (sub) {
    ctx.font = '700 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(sub, VIEW_W / 2, 352);
    ctx.fillText(sub, VIEW_W / 2, 352);
  }
}

// ---- title cover ----

export function drawTitle(ctx, p1, p2, t) {
  ctx.fillStyle = 'rgba(8,4,22,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(0, 90, 0, 210);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.45, '#ff7a1a');
  grad.addColorStop(1, '#ff2e63');
  ctx.font = '900 118px Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,4,20,0.9)';
  ctx.strokeText('EMBER CLASH', VIEW_W / 2, 178);
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 178);

  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillStyle = '#a8d8ff';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME ON A NIGHT ROOFTOP', VIEW_W / 2, 226);

  drawStatCard(ctx, 130, 268, p1, '#ff7a1a');
  drawStatCard(ctx, 800, 268, p2, '#3fa9ff');

  const pulse = 0.65 + 0.35 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  ctx.textAlign = 'center';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS ANY KEY TO FIGHT', VIEW_W / 2, 548);
  ctx.globalAlpha = 1;
  ctx.font = '400 19px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Best of 3 rounds · 60 second timer · land hits to charge your super', VIEW_W / 2, 588);
  ctx.fillText('An AI demo fight plays behind this screen — the same brain plays player 2.', VIEW_W / 2, 616);
}

function drawStatCard(ctx, x, y, f, accent) {
  const w = 350, h = 208;
  ctx.fillStyle = 'rgba(8,4,22,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();

  // Portrait circle.
  ctx.fillStyle = f.cfg.color;
  ctx.beginPath(); ctx.arc(x + 52, y + 52, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.cfg.name[0], x + 52, y + 65);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillText(f.cfg.name, x + 100, y + 46);
  ctx.font = '400 17px Arial, sans-serif';
  ctx.fillStyle = '#ffd9b0';
  ctx.fillText(f.cfg.title, x + 100, y + 72);

  ctx.font = '400 17px Arial, sans-serif';
  ctx.fillStyle = '#e8e8f0';
  const rows = [
    ['Walk speed', String(f.cfg.walk)],
    ['Punch', `${f.cfg.punchDmg} dmg · ${f.cfg.punchReach} reach`],
    ['Kick', `${f.cfg.kickDmg} dmg · ${f.cfg.kickReach} reach`],
    ['Super', `${f.cfg.superName} · ${f.cfg.superDmg} dmg${f.id === 'rin' ? ' + slow' : ''}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 108 + i * 24;
    ctx.fillStyle = '#b9b9cc';
    ctx.fillText(k, x + 22, ry);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(v, x + 122, ry);
  });
  ctx.font = '400 14px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(f.id === 'kai' ? 'P1 · A/D move · F punch · G kick · H super' : 'P2 · ←/→ move · K punch · L kick · ; super', x + 22, y + 196);
}
