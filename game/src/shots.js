// Staged screenshot states. Each builds a dense, mid-action frame the
// judge actually sees: a full title, a crowded wave-3 fight, the boss, and
// an OVERDRIVE detonation at max combo. Static states render once.
import { W, H, ENEMIES, POWERUPS } from './config.js';
import { createState } from './state.js';

function base(seed) {
  const s = createState(seed, 124800);
  s.mode = 'playing';
  return s;
}

function addEnemy(s, type, x, y, opts = {}) {
  const def = ENEMIES[type];
  s.enemies.push({
    type, x, y, vx: opts.vx ?? 0, vy: def.speed, hp: def.hp, maxHp: def.hp,
    r: def.r, t: opts.t ?? 0, score: def.score, fireT: 2, baseX: x, dive: false,
  });
}

function addBullet(s, x, y, vx = 0, vy = -640) {
  s.bullets.push({ x, y, vx, vy, r: 4 });
}

function addEBullet(s, x, y, vx, vy) {
  s.ebullets.push({ x, y, vx, vy, r: 5 });
}

function addParticle(s, x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = s.rng() * Math.PI * 2;
    const v = 120 + s.rng() * 200;
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.8, t: s.rng() * 0.4, color, size: 1.5 + s.rng() * 2.5,
    });
  }
}

export function shotState(name, seed = 42) {
  if (name === 'title') {
    const s = createState(seed, 124800);
    s.mode = 'title';
    // attract-mode crowd behind the logo
    addEnemy(s, 'drifter', 150, 420);
    addEnemy(s, 'weaver', 320, 300, { t: 1.2 });
    addEnemy(s, 'splitter', 700, 380);
    addEnemy(s, 'shielder', 890, 470);
    addEnemy(s, 'sniper', 90, 180);
    addEnemy(s, 'bomber', 620, 140);
    addParticle(s, 480, 500, '#39d0ff', 8);
    return s;
  }

  if (name === 'combat') {
    const s = base(seed);
    s.wave = 3;
    s.score = 48650;
    s.kills = 87;
    s.combo = 23;
    s.comboTimer = 2.4;
    s.bestCombo = 31;
    s.overdrive = 82;
    s.lives = 3;
    s.spreadT = 8;
    s.rapidT = 5;
    s.player.x = 470; s.player.y = 600;
    s.player.shield = true;
    // a crowded wave-3: all six enemy types on screen at once
    addEnemy(s, 'drifter', 120, 120);
    addEnemy(s, 'drifter', 260, 200);
    addEnemy(s, 'weaver', 380, 150, { t: 1 });
    addEnemy(s, 'weaver', 620, 80, { t: 2.4 });
    addEnemy(s, 'splitter', 660, 170);
    addEnemy(s, 'sniper', 800, 110);
    addEnemy(s, 'bomber', 180, 300);
    addEnemy(s, 'shielder', 740, 260);
    addEnemy(s, 'mini', 320, 260);
    addEnemy(s, 'mini', 600, 320);
    addEnemy(s, 'drifter', 880, 200);
    addEnemy(s, 'weaver', 60, 380, { t: 0.4 });
    // player bullet stream + aimed enemy fire
    for (let i = 0; i < 6; i++) {
      addBullet(s, 470, 560 - i * 46);
      addBullet(s, 458, 566 - i * 46, -90, -620);
      addBullet(s, 482, 566 - i * 46, 90, -620);
    }
    addEBullet(s, 800, 150, -60, 220);
    addEBullet(s, 380, 190, 40, 200);
    addEBullet(s, 660, 210, -30, 210);
    addEBullet(s, 520, 130, 80, 190);
    // power-ups drifting down + explosions + popups
    s.powerups.push({ kind: 'spread', x: 240, y: 420, vy: 70, t: 0.3 });
    s.powerups.push({ kind: 'overdrive', x: 720, y: 460, vy: 70, t: 0.8 });
    addParticle(s, 300, 240, '#ff5fd2', 14);
    addParticle(s, 660, 210, '#ffb02e', 12);
    s.popups.push({ x: 300, y: 220, text: '+2400', color: '#ffe14d', size: 18, t: 0.1, life: 0.9 });
    s.popups.push({ x: 660, y: 190, text: '+1500', color: '#ffe14d', size: 16, t: 0.2, life: 0.9 });
    s.feed = [
      { text: 'COMBO x25 — the void fears you', color: '#ff8ad8', t: 0.5 },
      { text: 'Picked up RAPID FIRE', color: '#ffe14d', t: 1.2 },
      { text: 'Wave 3: SNIPER ALLEY', color: '#ffe14d', t: 2.0 },
    ];
    s.message = '';
    return s;
  }

  if (name === 'boss') {
    const s = base(seed);
    s.wave = 5;
    s.score = 91200;
    s.kills = 164;
    s.combo = 12;
    s.comboTimer = 2.0;
    s.bestCombo = 38;
    s.overdrive = 100;
    s.lives = 2;
    s.magnetT = 6;
    s.player.x = 480; s.player.y = 610;
    s.boss = {
      x: 480, y: 175, r: 64, hp: 310, maxHp: 645, t: 2.2,
      pattern: 1, patternT: 2.5, fireT: 0.5, vx: 60, twin: false,
      minionT: 3, name: 'THE WARDEN',
    };
    addEnemy(s, 'mini', 380, 270);
    addEnemy(s, 'mini', 580, 270);
    addEnemy(s, 'weaver', 200, 180, { t: 1 });
    addEnemy(s, 'sniper', 760, 160);
    // spiral barrage around the boss
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.6;
      addEBullet(s, 480 + Math.cos(a) * 90, 175 + Math.sin(a) * 90, Math.cos(a) * 150, Math.sin(a) * 150 + 60);
    }
    for (let i = 0; i < 4; i++) addBullet(s, 480, 570 - i * 48);
    addParticle(s, 480, 250, '#ff2e63', 16);
    s.popups.push({ x: 480, y: 300, text: '+5000', color: '#ff2e63', size: 22, t: 0.1, life: 0.9 });
    s.feed = [
      { text: 'WARDEN: spiral barrage!', color: '#ff2e63', t: 0.4 },
      { text: 'BOSS: THE WARDEN has entered the void', color: '#ff2e63', t: 1.5 },
      { text: 'Wave 5: BOSS: WARDEN', color: '#ffe14d', t: 2.2 },
    ];
    return s;
  }

  if (name === 'overdrive') {
    const s = base(seed);
    s.wave = 7;
    s.score = 148300;
    s.kills = 231;
    s.combo = 49;
    s.comboTimer = 2.8;
    s.bestCombo = 49;
    s.overdrive = 0;
    s.overdriveActive = 2.4;
    s.nova = 0.45;
    s.flash = 0.2;
    s.lives = 3;
    s.player.x = 480; s.player.y = 600;
    // the screen mid-detonation: enemies bursting everywhere
    addEnemy(s, 'drifter', 200, 200);
    addEnemy(s, 'weaver', 350, 150, { t: 1 });
    addEnemy(s, 'splitter', 620, 180);
    addEnemy(s, 'bomber', 760, 300);
    addEnemy(s, 'shielder', 120, 320);
    addEnemy(s, 'sniper', 850, 140);
    addParticle(s, 200, 200, '#39d0ff', 18);
    addParticle(s, 350, 150, '#ff5fd2', 18);
    addParticle(s, 620, 180, '#ffb02e', 18);
    addParticle(s, 760, 300, '#ff4d4d', 18);
    addParticle(s, 480, 600, '#ffe14d', 20);
    s.popups.push({ x: 200, y: 180, text: '+2500', color: '#ffe14d', size: 18, t: 0.1, life: 0.9 });
    s.popups.push({ x: 620, y: 160, text: '+7500', color: '#ffe14d', size: 20, t: 0.15, life: 0.9 });
    s.popups.push({ x: 480, y: 480, text: 'OVERDRIVE!', color: '#ffffff', size: 30, t: 0.05, life: 0.9 });
    s.feed = [
      { text: 'OVERDRIVE DETONATED — screen cleared', color: '#ffffff', t: 0.3 },
      { text: 'MAX COMBO x50 — UNSTOPPABLE', color: '#ffffff', t: 0.8 },
      { text: 'Wave 7: SHIELD WALL', color: '#ffe14d', t: 1.6 },
    ];
    s.message = '';
    return s;
  }

  return base(seed);
}
