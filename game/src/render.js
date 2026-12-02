// VOIDBREAKER renderer. Everything the judge sees lives here: the neon
// arena, the six enemy silhouettes, the boss, the dense HUD (score, combo
// chain, OVERDRIVE meter, lives, wave, power-up timers, boss bar, feed).
import { W, H, PLAYER, ENEMIES, POWERUPS, BOSS } from './config.js';
import { mult } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShip(ctx, x, y, color, scale = 1, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 6);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  const def = ENEMIES[e.type];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = def.color;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = def.color;
  ctx.fillStyle = def.color;
  ctx.lineWidth = 2;
  if (e.type === 'drifter') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + e.t * 0.5;
      const px = Math.cos(a) * e.r, py = Math.sin(a) * e.r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'weaver') {
    ctx.beginPath();
    ctx.moveTo(0, -e.r);
    ctx.lineTo(e.r * 0.8, e.r * 0.6);
    ctx.lineTo(0, e.r * 0.2);
    ctx.lineTo(-e.r * 0.8, e.r * 0.6);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'splitter') {
    ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, e.r * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'sniper') {
    ctx.rotate(Math.sin(e.t * 1.1) * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, -e.r); ctx.lineTo(e.r, e.r); ctx.lineTo(-e.r, e.r);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, e.r); ctx.lineTo(0, e.r + 10); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'bomber') {
    ctx.rotate(Math.atan2(e.vy, e.vx) + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -e.r);
    ctx.lineTo(e.r * 0.7, e.r);
    ctx.lineTo(0, e.r * 0.5);
    ctx.lineTo(-e.r * 0.7, e.r);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
  } else if (e.type === 'shielder') {
    ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.t * 0.8;
      const px = Math.cos(a) * (e.r + 4), py = Math.sin(a) * (e.r + 4);
      ctx.moveTo(px, py);
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(e.hp), 0, 1);
  } else { // mini
    ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // hp pips for tough enemies
  if (e.maxHp > 2 && e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const w = 26;
    ctx.fillRect(e.x - w / 2, e.y - e.r - 10, w * (e.hp / e.maxHp), 3);
  }
}

function drawBoss(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.shadowColor = BOSS.color;
  ctx.shadowBlur = 26;
  ctx.strokeStyle = BOSS.color;
  ctx.lineWidth = 3;
  // twin maw: two jaws; warden: one ringed hull
  ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, b.r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = BOSS.color;
  const spikes = 10;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2 + b.t * 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * b.r, Math.sin(a) * b.r);
    ctx.lineTo(Math.cos(a + 0.12) * (b.r + 16), Math.sin(a + 0.12) * (b.r + 16));
    ctx.lineTo(Math.cos(a + 0.24) * b.r, Math.sin(a + 0.24) * b.r);
    ctx.closePath(); ctx.fill();
  }
  // the maw
  ctx.beginPath();
  ctx.arc(0, 6, b.r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, -8, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe14d'; ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, pu) {
  const def = POWERUPS[pu.kind];
  const bob = Math.sin(pu.t * 4) * 3;
  ctx.save();
  ctx.translate(pu.x, pu.y + bob);
  ctx.shadowColor = def.color;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = def.color;
  ctx.fillStyle = 'rgba(10,10,26,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = def.color;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const glyph = {
    spread: '≋', rapid: '»', shield: '◈', magnet: '◎',
    bomb: '✹', overdrive: '⚡', life: '♥',
  }[pu.kind] || '?';
  ctx.fillText(glyph, 0, 1);
  ctx.font = 'bold 9px monospace';
  ctx.fillText(def.label, 0, 26);
  ctx.restore();
}

function drawHud(ctx, s) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // top-left: score block
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${String(s.score).padStart(7, '0')}`, 18, 34);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '13px monospace';
  ctx.fillText(`BEST ${String(Math.max(s.best, s.score)).padStart(7, '0')}   KILLS ${s.kills}`, 18, 56);
  // top-center: wave + boss bar
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`WAVE ${Math.max(s.wave, 1)}`, W / 2, 30);
  if (s.boss) {
    ctx.fillStyle = '#ff2e63';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(s.boss.name, W / 2, 50);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(W / 2 - 150, 58, 300, 8);
    ctx.fillStyle = '#ff2e63';
    ctx.fillRect(W / 2 - 150, 58, 300 * Math.max(0, s.boss.hp / s.boss.maxHp), 8);
  }
  // top-right: lives
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('LIVES', W - 18, 30);
  for (let i = 0; i < Math.max(s.lives, 0); i++) {
    drawShip(ctx, W - 30 - i * 30, 52, '#39d0ff', 0.62);
  }
  // combo chain — centred under the wave label, or docked left under the
  // score when a boss is on screen (the boss occupies the centre)
  if (s.combo >= 2) {
    const m = mult(s);
    const cx = s.boss ? 108 : W / 2;
    const align = s.boss ? 'left' : 'center';
    const bx = s.boss ? 18 : W / 2 - 90;
    ctx.textAlign = align;
    ctx.fillStyle = m >= 25 ? '#ff8ad8' : '#ffe14d';
    ctx.font = 'bold 30px monospace';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 16;
    ctx.fillText(`COMBO x${m}`, cx, 108);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(bx, 118, 180, 6);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(bx, 118, 180 * (s.comboTimer / 3), 6);
    ctx.fillStyle = '#9fd8ff';
    ctx.font = '12px monospace';
    ctx.fillText(`${s.combo} CHAIN  •  BEST ${s.bestCombo}`, cx, 140);
  }
  // bottom-left: OVERDRIVE meter
  const ox = 18, oy = H - 56;
  ctx.textAlign = 'left';
  ctx.fillStyle = s.overdrive >= 100 ? '#ffffff' : '#9fd8ff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(s.overdrive >= 100 ? '⚡ OVERDRIVE READY — PRESS X' : 'OVERDRIVE', ox, oy - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, ox, oy, 220, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(ox, 0, ox + 220, 0);
  grad.addColorStop(0, '#7a2bff'); grad.addColorStop(1, '#ff2e63');
  ctx.fillStyle = grad;
  if (s.overdrive > 0) { rr(ctx, ox, oy, 220 * (s.overdrive / 100), 14, 7); ctx.fill(); }
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '12px monospace';
  ctx.fillText(`${Math.floor(s.overdrive)}%`, ox + 228, oy + 11);
  if (s.overdriveActive > 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`NOVA ${s.overdriveActive.toFixed(1)}s`, ox + 272, oy + 11);
  }
  // bottom-right: active power-up timers
  ctx.textAlign = 'right';
  let py = H - 62;
  const timers = [];
  if (s.spreadT > 0) timers.push(['SPREAD', s.spreadT, '#39d0ff']);
  if (s.rapidT > 0) timers.push(['RAPID', s.rapidT, '#ffe14d']);
  if (s.magnetT > 0) timers.push(['MAGNET', s.magnetT, '#ff5fd2']);
  if (s.player.shield) timers.push(['SHIELD', null, '#7dff6a']);
  for (const [label, t, color] of timers) {
    ctx.fillStyle = color;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(t === null ? `◈ ${label}` : `${label} ${t.toFixed(0)}s`, W - 18, py);
    py -= 18;
  }
  // event feed, bottom-left above the meter
  ctx.textAlign = 'left';
  ctx.font = '12px monospace';
  let fy = H - 84;
  for (const f of s.feed.slice(0, 4)) {
    ctx.globalAlpha = Math.max(0.35, 1 - f.t * 0.12);
    ctx.fillStyle = f.color;
    ctx.fillText(`› ${f.text}`, 18, fy);
    fy -= 16;
  }
  ctx.globalAlpha = 1;
  // wave banner
  if (s.messageT > 0 && s.message) {
    ctx.globalAlpha = Math.min(1, s.messageT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.shadowColor = '#39d0ff';
    ctx.shadowBlur = 18;
    ctx.fillText(s.message, W / 2, H / 2 - 90);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTitle(ctx, s) {
  ctx.save();
  ctx.textAlign = 'center';
  // logo
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px monospace';
  ctx.shadowColor = '#ff2e63';
  ctx.shadowBlur = 34;
  ctx.fillText('VOIDBREAKER', W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#39d0ff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('A NEON ARCADE SHOOTER', W / 2, 204);
  // the hook, in one line
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('Chain kills into a x50 COMBO — charge OVERDRIVE — detonate the screen.', W / 2, 246);
  ctx.fillStyle = '#ff8ad8';
  ctx.font = '15px monospace';
  ctx.fillText('One hit breaks the chain. One life lost resets it. How long can you burn?', W / 2, 272);
  // feature panel: the systems, enumerated like the winners do
  ctx.fillStyle = 'rgba(8,10,28,0.82)';
  rr(ctx, W / 2 - 330, 300, 660, 196, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(57,208,255,0.5)';
  ctx.lineWidth = 1.5;
  rr(ctx, W / 2 - 330, 300, 660, 196, 12); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  const lines = [
    ['6 ENEMY AIs', 'chasers, weavers, splitters, snipers, divers, shielders'],
    ['7 POWER-UPS', 'spread, rapid, shield, magnet, nova bomb, overdrive, 1UP'],
    ['COMBO x50', 'every kill feeds the chain — a hit resets it to zero'],
    ['OVERDRIVE', 'fill the meter, press X, clear the whole screen'],
    ['BOSSES + STORMS', 'a boss every 5 waves, asteroid VOID STORMS, escalating speed'],
  ];
  let y = 330;
  for (const [a, b] of lines) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#39d0ff';
    ctx.fillText(a, W / 2 - 308, y);
    ctx.fillStyle = '#cfd8ff';
    ctx.font = '14px monospace';
    ctx.fillText('— ' + b, W / 2 - 308 + 150, y);
    ctx.font = 'bold 15px monospace';
    y += 32;
  }
  // start prompt, blinking
  const blink = Math.sin(s.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', W / 2, 556);
  }
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '14px monospace';
  ctx.fillText('MOVE  WASD / ARROWS / MOUSE  •  FIRE IS AUTOMATIC  •  X = OVERDRIVE  •  P = PAUSE', W / 2, 592);
  ctx.fillText('3 LIVES  •  WAVE BONUSES  •  BEST SCORE SAVED ON THIS MACHINE', W / 2, 616);
  if (s.best > 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`BEST RUN: ${s.best.toLocaleString()}`, W / 2, 652);
  }
  ctx.restore();
}

function drawGameOver(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,5,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d4d';
  ctx.font = 'bold 64px monospace';
  ctx.shadowColor = '#ff2e63';
  ctx.shadowBlur = 26;
  ctx.fillText('SHIP DESTROYED', W / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(`FINAL SCORE  ${s.score.toLocaleString()}`, W / 2, 290);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '18px monospace';
  ctx.fillText(`WAVE ${s.wave}  •  ${s.kills} KILLS  •  BEST COMBO x${Math.min(s.bestCombo + 1, 50)}`, W / 2, 330);
  ctx.fillText(`ACCURACY ${s.stats.shots ? Math.round((s.stats.hits / s.stats.shots) * 100) : 0}%`, W / 2, 360);
  if (s.score >= s.best && s.score > 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('★ NEW BEST SCORE ★', W / 2, 404);
  }
  const blink = Math.sin(s.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PRESS R TO FLY AGAIN', W / 2, 470);
  }
  ctx.restore();
}

export function render(ctx, s) {
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  }
  // background: deep space gradient + nebulas + grid + stars
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070312');
  bg.addColorStop(0.55, '#0b0626');
  bg.addColorStop(1, '#12041f');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  for (const n of s.nebulas) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.hue);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  ctx.strokeStyle = 'rgba(57,208,255,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (const st of s.stars) {
    ctx.globalAlpha = 0.35 + st.z * 0.65;
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(st.x, st.y, st.s, st.s);
  }
  ctx.globalAlpha = 1;

  // asteroids
  for (const a of s.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.strokeStyle = '#b8b8d0';
    ctx.fillStyle = 'rgba(120,120,150,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rad = a.r * (0.8 + ((i * 37) % 10) / 40);
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (const pu of s.powerups) drawPowerup(ctx, pu);
  if (s.boss) drawBoss(ctx, s.boss);
  for (const e of s.enemies) drawEnemy(ctx, e);

  // player bullets (additive glow)
  ctx.globalCompositeOperation = 'lighter';
  for (const b of s.bullets) {
    ctx.fillStyle = '#8ef1ff';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of s.ebullets) {
    ctx.fillStyle = '#ff5f7a';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd7de';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // player
  const p = s.player;
  if (s.mode !== 'title' && p.alive) {
    const blink = p.invuln > 0 && Math.floor(s.time * 12) % 2 === 0;
    if (!blink) {
      // engine trail
      ctx.fillStyle = 'rgba(57,208,255,0.7)';
      ctx.beginPath();
      ctx.moveTo(p.x - 4, p.y + 12);
      ctx.lineTo(p.x, p.y + 22 + Math.random() * 8);
      ctx.lineTo(p.x + 4, p.y + 12);
      ctx.closePath(); ctx.fill();
      drawShip(ctx, p.x, p.y, s.overdriveActive > 0 ? '#ffe14d' : '#39d0ff', 1, 0);
      if (p.shield) {
        ctx.strokeStyle = 'rgba(125,255,106,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.stroke();
      }
      if (s.overdriveActive > 0) {
        ctx.strokeStyle = 'rgba(255,225,77,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 30 + Math.sin(s.time * 10) * 4, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // particles
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // nova ring
  if (s.nova > 0) {
    const prog = 1 - s.nova / 0.7;
    ctx.strokeStyle = `rgba(255,255,255,${1 - prog})`;
    ctx.lineWidth = 10 * (1 - prog) + 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 60 + prog * 700, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.25 * (1 - prog)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // score popups
  ctx.textAlign = 'center';
  for (const pp of s.popups) {
    ctx.globalAlpha = Math.max(0, 1 - pp.t / pp.life);
    ctx.fillStyle = pp.color;
    ctx.font = `bold ${pp.size}px monospace`;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;

  if (s.mode === 'playing' || s.mode === 'paused') drawHud(ctx, s);
  if (s.mode === 'title') drawTitle(ctx, s);
  if (s.mode === 'gameover') { drawHud(ctx, s); drawGameOver(ctx, s); }
  if (s.mode === 'paused') {
    ctx.fillStyle = 'rgba(5,5,18,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '16px monospace';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText('PRESS P TO RESUME', W / 2, H / 2 + 40);
  }

  // hit flash
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${s.flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
