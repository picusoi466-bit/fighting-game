// Ember Clash v2 — rendering: fighters, particles, HUD, banners, title.
// Fighters are drawn as posed figures (limbs, gi, headband, blade) so each
// state reads at a glance even when the screenshot is shrunk.

import { VIEW_W, VIEW_H, GROUND_Y, ROUND_TIME } from './config.js';
import { drawStage } from './stage.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Pose joints for a fighter, from its state and frame. Returns hip, shoulder,
// head, hands, feet — all in world coordinates, facing `dir`.
function poseFor(f, frame) {
  const d = f.dir;
  const t = f.stateT;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.08 + f.x) * 2 : 0;
  const hipY = f.y - 68 + bob;
  const shY = f.y - 104 + bob;
  const headY = f.y - 122 + bob;
  const hip = { x: f.x, y: hipY };
  const shoulder = { x: f.x, y: shY };
  const head = { x: f.x + d * 2, y: headY };
  let handF = { x: f.x + d * 26, y: shY + 6 };
  let handB = { x: f.x - d * 14, y: shY + 10 };
  let footF = { x: f.x + d * 14, y: f.y };
  let footB = { x: f.x - d * 14, y: f.y };
  let lean = 0;

  if (f.state === 'walk') {
    const s = Math.sin(t * 0.5) * 16;
    footF = { x: f.x + d * s, y: f.y };
    footB = { x: f.x - d * s, y: f.y - Math.abs(Math.cos(t * 0.5)) * 6 };
    handF = { x: f.x + d * 24, y: shY + 4 + Math.sin(t * 0.5) * 4 };
  } else if (f.state === 'jump') {
    footF = { x: f.x + d * 12, y: f.y - 22 };
    footB = { x: f.x - d * 10, y: f.y - 30 };
    handF = { x: f.x + d * 20, y: shY - 14 };
    handB = { x: f.x - d * 16, y: shY - 10 };
  } else if (f.state === 'attack' && f.attackKind === 'punch') {
    const ext = t < 5 ? (t / 5) * 46 : t < 9 ? 46 : 46 * (1 - (t - 9) / 9);
    handF = { x: f.x + d * (26 + ext), y: shY + 2 };
    handB = { x: f.x - d * 10, y: shY + 14 };
    lean = d * 6;
  } else if (f.state === 'attack' && f.attackKind === 'kick') {
    const ext = t < 9 ? (t / 9) * 62 : t < 14 ? 62 : 62 * (1 - (t - 14) / 13);
    footF = { x: f.x + d * (14 + ext), y: f.y - 52 };
    footB = { x: f.x - d * 12, y: f.y };
    handB = { x: f.x - d * 22, y: shY - 6 };
    handF = { x: f.x + d * 10, y: shY + 10 };
    lean = -d * 8;
  } else if (f.state === 'block') {
    handF = { x: f.x + d * 26, y: shY - 8 };
    handB = { x: f.x + d * 24, y: shY + 12 };
  } else if (f.state === 'hit') {
    lean = -d * 12;
    handF = { x: f.x - d * 20, y: shY - 12 };
    handB = { x: f.x - d * 24, y: shY + 6 };
    footF = { x: f.x + d * 18, y: f.y };
  } else if (f.state === 'win') {
    handF = { x: f.x + d * 8, y: shY - 52 - Math.abs(Math.sin(t * 0.15)) * 6 };
    handB = { x: f.x - d * 18, y: shY + 8 };
  } else if (f.state === 'intro') {
    handF = { x: f.x + d * 20, y: shY + 16 };
    handB = { x: f.x - d * 12, y: shY + 16 };
  }
  return { hip, shoulder, head, handF, handB, footF, footB, lean };
}

function drawFighter(ctx, f, frame) {
  const def = f.def;
  const d = f.dir;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat on the rooftop.
    ctx.save();
    ctx.translate(f.x, GROUND_Y + 6);
    ctx.rotate(d * 0.06);
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(-d * 8, -4, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, -d * 62, -6, 13, '#e8b98a');
    ctx.fillStyle = '#222';
    ctx.fillRect(-d * 74, -12, 12, 4);
    ctx.restore();
    return;
  }

  const p = poseFor(f, frame);
  const flash = f.flash > 0;

  // Aura glow.
  const aura = ctx.createRadialGradient(f.x, f.y - 70, 10, f.x, f.y - 70, 110);
  aura.addColorStop(0, def.glow);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(f.x, f.y - 70, 110, 0, Math.PI * 2);
  ctx.fill();

  const gi = flash ? '#ffffff' : def.color;
  const giDark = flash ? '#ffffff' : def.dark;
  const skin = flash ? '#ffffff' : '#e8b98a';

  // Legs.
  limb(ctx, p.hip.x, p.hip.y, p.footF.x, p.footF.y, 13, giDark);
  limb(ctx, p.hip.x, p.hip.y, p.footB.x, p.footB.y, 13, giDark);
  // Feet.
  circle(ctx, p.footF.x, p.footF.y - 2, 7, '#1c1420');
  circle(ctx, p.footB.x, p.footB.y - 2, 7, '#1c1420');
  // Torso (gi) with belt.
  ctx.strokeStyle = gi;
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.hip.x + p.lean * 0.4, p.hip.y);
  ctx.lineTo(p.shoulder.x + p.lean, p.shoulder.y);
  ctx.stroke();
  ctx.strokeStyle = '#1c1420';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(p.hip.x - 14, p.hip.y - 4);
  ctx.lineTo(p.hip.x + 14, p.hip.y - 4);
  ctx.stroke();
  // Back arm, then head, then front arm (front arm over the body).
  limb(ctx, p.shoulder.x, p.shoulder.y, p.handB.x, p.handB.y, 10, giDark);
  // Head.
  circle(ctx, p.head.x + p.lean * 0.5, p.head.y, 15, skin);
  if (def.key === 'kai') {
    // Spiky ember hair + red headband.
    ctx.fillStyle = flash ? '#fff' : '#2b1a12';
    ctx.beginPath();
    ctx.moveTo(p.head.x - 14, p.head.y - 4);
    ctx.lineTo(p.head.x - 18, p.head.y - 22);
    ctx.lineTo(p.head.x - 8, p.head.y - 14);
    ctx.lineTo(p.head.x - 2, p.head.y - 26);
    ctx.lineTo(p.head.x + 6, p.head.y - 14);
    ctx.lineTo(p.head.x + 14, p.head.y - 22);
    ctx.lineTo(p.head.x + 14, p.head.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(p.head.x - 15, p.head.y - 8, 30, 5);
    ctx.fillRect(p.head.x - d * 15 - 10, p.head.y - 6, 12, 3);
  } else {
    // Long frost hair + blue headband, katana on the back.
    ctx.fillStyle = flash ? '#fff' : '#101c33';
    ctx.beginPath();
    ctx.ellipse(p.head.x - d * 4, p.head.y - 2, 13, 20, d * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e7bff';
    ctx.fillRect(p.head.x - 15, p.head.y - 8, 30, 5);
    ctx.strokeStyle = '#c8ccd4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.shoulder.x - d * 14, p.shoulder.y + 26);
    ctx.lineTo(p.shoulder.x + d * 16, p.shoulder.y - 34);
    ctx.stroke();
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.shoulder.x - d * 14, p.shoulder.y + 26);
    ctx.lineTo(p.shoulder.x - d * 8, p.shoulder.y + 18);
    ctx.stroke();
  }
  // Front arm.
  limb(ctx, p.shoulder.x, p.shoulder.y, p.handF.x, p.handF.y, 11, gi);
  circle(ctx, p.handF.x, p.handF.y, 7, skin);
  circle(ctx, p.handB.x, p.handB.y, 6, skin);
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = `rgba(255,${200 + Math.floor(55 * a)},80,${a})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 1.2, p.y - p.vy * 1.2);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,220,120,${a * 0.9})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - a) + 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(180,160,140,${a * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * a)},40,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDamageNumbers(ctx, nums) {
  ctx.textAlign = 'center';
  for (const n of nums) {
    const a = Math.max(0, n.life / n.maxLife);
    ctx.font = `900 ${n.size}px Arial, sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = `rgba(0,0,0,${a})`;
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.globalAlpha = a;
    ctx.fillText(n.text, n.x, n.y);
    ctx.globalAlpha = 1;
  }
}

function healthBar(ctx, x, y, w, h, frac, ghostFrac, color, light, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) { ctx.scale(-1, 1); ctx.translate(-w, 0); }
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 14, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  // Ghost (recent damage) in pale red, then the live bar.
  const ghostW = Math.max(0, (w - 16) * ghostFrac);
  ctx.fillStyle = 'rgba(255,120,90,0.9)';
  ctx.fillRect(4, 4, ghostW, h - 8);
  const liveW = Math.max(0, (w - 16) * frac);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, light);
  ctx.fillStyle = grad;
  ctx.fillRect(4, 4, liveW, h - 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 14, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, G) {
  const [a, b] = G.fighters;
  ctx.textAlign = 'left';
  // KAI bar (left) and RIN bar (right).
  healthBar(ctx, 40, 26, 500, 26, a.hp / a.def.hp, a.hpGhost / a.def.hp, a.def.color, a.def.light, false);
  healthBar(ctx, 740, 26, 500, 26, b.hp / b.def.hp, b.hpGhost / b.def.hp, b.def.color, b.def.light, true);
  ctx.font = '900 26px Arial, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.fillStyle = '#ffffff';
  ctx.strokeText('KAI', 44, 84);
  ctx.fillText('KAI', 44, 84);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText('THE EMBER FIST', 120, 82);
  ctx.fillStyle = '#ffb347';
  ctx.fillText('THE EMBER FIST', 120, 82);
  ctx.textAlign = 'right';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeText('RIN', 1236, 84);
  ctx.fillText('RIN', 1236, 84);
  ctx.textAlign = 'left';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText('THE FROST BLADE', 1040, 82);
  ctx.fillStyle = '#8fd0ff';
  ctx.fillText('THE FROST BLADE', 1040, 82);
  // Round-win pips.
  for (let i = 0; i < 2; i++) {
    circle(ctx, 52 + i * 26, 102, 9, i < a.wins ? '#ffd24d' : 'rgba(255,255,255,0.25)');
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(52 + i * 26, 102, 9, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, 1228 - i * 26, 102, 9, i < b.wins ? '#ffd24d' : 'rgba(255,255,255,0.25)');
    ctx.beginPath();
    ctx.arc(1228 - i * 26, 102, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath();
  ctx.arc(640, 52, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd24d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 52, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = G.timer <= 10 ? '#ff5a4d' : '#ffffff';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(G.timer))), 640, 64);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = '#ffd24d';
  ctx.fillText('ROUND ' + G.round, 640, 108);
  // Control hints, small at the bottom.
  ctx.font = '700 14px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick', 40, 786);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · K punch · L kick', 1240, 786);
}

function drawBanner(ctx, G) {
  if (!G.banner) return;
  const t = G.bannerT;
  const scale = t < 8 ? 0.6 + (t / 8) * 0.4 : 1;
  const alpha = t > 90 ? Math.max(0, 1 - (t - 90) / 20) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 92px Arial, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(G.banner, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  if (G.banner === 'K.O.') {
    grad.addColorStop(0, '#ffdf4d');
    grad.addColorStop(1, '#ff3d00');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#ffd24d');
  }
  ctx.fillStyle = grad;
  ctx.fillText(G.banner, 0, 0);
  if (G.bannerSub) {
    ctx.font = '900 30px Arial, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(G.bannerSub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(G.bannerSub, 0, 52);
  }
  ctx.restore();
}

function drawTitle(ctx, G) {
  // Dim the attract fight behind the title.
  ctx.fillStyle = 'rgba(8,4,18,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const pulse = 0.75 + 0.25 * Math.sin(G.frame * 0.06);
  ctx.textAlign = 'center';
  // Logo.
  ctx.font = '900 110px Arial, sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.strokeText('EMBER CLASH', 640, 210);
  const lg = ctx.createLinearGradient(0, 120, 0, 220);
  lg.addColorStop(0, '#ffe9a8');
  lg.addColorStop(0.5, '#ff7a1a');
  lg.addColorStop(1, '#ff2e00');
  ctx.fillStyle = lg;
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.font = '800 26px Arial, sans-serif';
  ctx.fillStyle = '#8fd0ff';
  ctx.fillText('— TWO-PLAYER FIGHTING GAME —', 640, 252);
  // Fighter cards.
  const cards = [
    { x: 330, f: G.fighters[0], tag: 'P1' },
    { x: 950, f: G.fighters[1], tag: 'P2' },
  ];
  for (const c of cards) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(c.x - 150, 300, 300, 130);
    ctx.strokeStyle = c.f.def.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(c.x - 150, 300, 300, 130);
    ctx.fillStyle = c.f.def.color;
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText(c.f.def.name, c.x, 352);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillText(c.f.def.title, c.x, 382);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText(c.tag + '  ·  walk ' + c.f.def.walk + '  ·  punch ' + c.f.def.punch.dmg + '  ·  kick ' + c.f.def.kick.dmg, c.x, 410);
  }
  ctx.fillStyle = '#ff5a4d';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.fillText('VS', 640, 372);
  // Controls.
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText('P1:  A/D move   W jump   S block   F punch   G kick', 640, 480);
  ctx.fillText('P2:  ←/→ move   ↑ jump   ↓ block   K punch   L kick', 640, 510);
  ctx.fillStyle = '#ffd24d';
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText('Best of 3 rounds · 60 seconds · R restart · P pause', 640, 544);
  // Press any key, blinking.
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText('PRESS ANY KEY TO FIGHT', 640, 620);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('An AI demo fight is running behind this screen', 640, 656);
}

export function drawGame(ctx, G) {
  ctx.save();
  // Camera: zoom around the fight center + shake.
  const cam = G.camera;
  const cx = 640;
  const cy = 420;
  ctx.translate(cx, cy);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cx + cam.shakeX, -cy + cam.shakeY);
  // Stage, embers, fighters, particles, damage numbers (world space).
  drawStage(ctx, G.frame, G.time);
  ctx.fillStyle = 'rgba(255,150,50,0.8)';
  for (const e of G.embers) {
    ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(G.frame * 0.03 + e.phase));
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.fighters) drawFighter(ctx, f, G.frame);
  drawParticles(ctx, G.particles);
  drawDamageNumbers(ctx, G.dmgNums);
  ctx.restore();
  // Screen-space UI.
  if (G.mode !== 'title') {
    drawHud(ctx, G);
    drawBanner(ctx, G);
  }
  if (G.mode === 'title') drawTitle(ctx, G);
  if (G.mode === 'matchEnd') {
    ctx.fillStyle = 'rgba(8,4,18,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = '900 84px Arial, sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    const winner = G.fighters[0].wins >= 2 ? G.fighters[0] : G.fighters[1];
    ctx.strokeText(winner.def.name + ' WINS!', 640, 340);
    ctx.fillStyle = winner.def.color;
    ctx.fillText(winner.def.name + ' WINS!', 640, 340);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('Press R to fight again', 640, 420);
  }
  if (G.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 400);
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('Press P to resume', 640, 440);
  }
}
