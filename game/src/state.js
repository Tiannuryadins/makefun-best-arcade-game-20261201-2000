// VOIDBREAKER game state + update. Pure logic, no DOM, no canvas: the
// node smoke test imports this file and plays whole games headlessly.
// Rendering lives in render.js and only reads this state.
import {
  W, H, PLAYER, ENEMIES, POWERUPS, POWERUP_KEYS, WAVE_FAMILIES, BOSS,
  COMBO_WINDOW, COMBO_CAP, OVERDRIVE_PER_KILL, OVERDRIVE_MAX,
  DROP_CHANCE, ASTEROID_HP,
} from './config.js';
import { makeRng, pick, range, chance, clamp, dist2 } from './random.js';

export function createState(seed = 1337, best = 0) {
  const rng = makeRng(seed);
  return {
    seed, rng, best,
    mode: 'title', // title | playing | paused | gameover
    time: 0,
    score: 0,
    wave: 0,
    lives: PLAYER.lives,
    kills: 0,
    // combo chain
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    // overdrive
    overdrive: 0,
    overdriveActive: 0, // seconds of invulnerability left after firing
    nova: 0, // nova flash timer (visual)
    // player
    player: { x: W / 2, y: H - 110, vx: 0, vy: 0, fireCd: 0, invuln: 0, shield: false, alive: true },
    spreadT: 0, rapidT: 0, magnetT: 0,
    bullets: [], ebullets: [], enemies: [], asteroids: [],
    powerups: [], particles: [], popups: [], feed: [],
    spawnQueue: [], spawnT: 0, waveState: 'idle', waveT: 0,
    boss: null, bossBar: 0,
    shake: 0, flash: 0,
    stats: { shots: 0, hits: 0 },
    message: '', messageT: 0,
    // starfield layers (fixed stars, parallax by speed)
    stars: Array.from({ length: 110 }, (_, i) => ({
      x: rng() * W, y: rng() * H, z: 0.3 + rng() * 0.7, s: 0.6 + rng() * 1.6,
    })),
    nebulas: Array.from({ length: 5 }, () => ({
      x: rng() * W, y: rng() * H, r: 120 + rng() * 180,
      hue: pick(rng, ['#1a0b2e', '#0b1e3a', '#2e0b1e', '#0b2e26']),
    })),
  };
}

export function mult(s) { return Math.min(COMBO_CAP, 1 + s.combo); }

function addFeed(s, text, color = '#9fd8ff') {
  s.feed.unshift({ text, color, t: 0 });
  if (s.feed.length > 4) s.feed.pop();
}

function popup(s, x, y, text, color = '#ffffff', size = 16) {
  s.popups.push({ x, y, text, color, size, t: 0, life: 0.9 });
}

function burst(s, x, y, color, n = 14, speed = 220) {
  for (let i = 0; i < n; i++) {
    const a = s.rng() * Math.PI * 2;
    const v = speed * (0.3 + s.rng() * 0.9);
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + s.rng() * 0.5, t: 0, color, size: 1.5 + s.rng() * 2.5,
    });
  }
}

function waveDef(wave) {
  return WAVE_FAMILIES[(wave - 1) % WAVE_FAMILIES.length];
}

function startWave(s, wave) {
  s.wave = wave;
  const def = waveDef(wave);
  s.waveState = 'spawning';
  s.waveT = 0;
  const count = Math.min(10 + wave * 3, 42);
  s.spawnQueue = [];
  for (let i = 0; i < count; i++) {
    s.spawnQueue.push(pick(s.rng, def.pool));
  }
  s.spawnT = 0.4;
  s.message = `WAVE ${wave} — ${def.name}`;
  s.messageT = 2.4;
  addFeed(s, `Wave ${wave}: ${def.name}`, '#ffe14d');
  if (def.twist === 'asteroids') {
    for (let i = 0; i < 4 + Math.min(wave, 6); i++) {
      s.asteroids.push({
        x: range(s.rng, 40, W - 40), y: range(s.rng, -H, -40),
        vx: range(s.rng, -30, 30), vy: range(s.rng, 40, 90),
        r: 16 + s.rng() * 18, hp: ASTEROID_HP, rot: s.rng() * 6.28, vr: range(s.rng, -1, 1),
      });
    }
    addFeed(s, 'VOID STORM — asteroids inbound!', '#ff8ad8');
  }
  if (def.twist === 'boss') spawnBoss(s, wave);
}

function spawnBoss(s, wave) {
  const isTwin = waveDef(wave).name.includes('TWIN');
  s.boss = {
    x: W / 2, y: 175, r: BOSS.r, hp: BOSS.hpBase + BOSS.hpPerWave * wave,
    maxHp: BOSS.hpBase + BOSS.hpPerWave * wave,
    t: 0, pattern: 0, patternT: 4, fireT: 1.2, vx: 60, twin: isTwin,
    minionT: 5, name: isTwin ? 'TWIN MAW' : 'THE WARDEN',
  };
  s.bossBar = 1;
  addFeed(s, `BOSS: ${s.boss.name} has entered the void`, '#ff2e63');
}

function spawnEnemy(s, type) {
  const def = ENEMIES[type];
  const hpScale = 1 + Math.floor((s.wave - 1) / 4);
  const e = {
    type, x: range(s.rng, 40, W - 40), y: -30,
    vx: 0, vy: def.speed * (1 + s.wave * 0.03),
    hp: def.hp * (type === 'shielder' ? hpScale : 1),
    maxHp: def.hp * (type === 'shielder' ? hpScale : 1),
    r: def.r, t: range(s.rng, 0, 6.28), score: def.score,
    fireT: range(s.rng, 1.2, 2.6), baseX: 0, dive: false,
  };
  e.baseX = e.x;
  if (type === 'bomber') e.dive = true;
  s.enemies.push(e);
}

function killEnemy(s, e, award = true) {
  const idx = s.enemies.indexOf(e);
  if (idx !== -1) s.enemies.splice(idx, 1);
  burst(s, e.x, e.y, ENEMIES[e.type].color, e.type === 'shielder' ? 26 : 16);
  s.kills++;
  if (award) {
    const m = mult(s);
    const pts = e.score * m;
    s.score += pts;
    popup(s, e.x, e.y, `+${pts}`, '#ffe14d', m >= 10 ? 20 : 15);
    s.combo++;
    s.comboTimer = COMBO_WINDOW;
    if (s.combo > s.bestCombo) s.bestCombo = s.combo;
    s.overdrive = clamp(s.overdrive + OVERDRIVE_PER_KILL * (1 + Math.min(s.combo, 20) / 20), 0, OVERDRIVE_MAX);
    if (s.combo === 10) addFeed(s, 'COMBO x10 — keep it burning!', '#ffe14d');
    if (s.combo === 25) addFeed(s, 'COMBO x25 — the void fears you', '#ff8ad8');
    if (s.combo === 50) addFeed(s, 'MAX COMBO x50 — UNSTOPPABLE', '#ffffff');
    if (chance(s.rng, DROP_CHANCE)) dropPowerup(s, e.x, e.y);
  }
  if (e.type === 'splitter') {
    // minis pop UP and out of the wreck with a short spawn grace, so
    // killing a splitter point-blank does not instantly punish the player
    for (let i = -1; i <= 1; i++) {
      s.enemies.push({
        type: 'mini', x: e.x + i * 18, y: e.y - 6, vx: i * 140, vy: -80,
        hp: 1, maxHp: 1, r: 9, t: 0, score: 25, fireT: 99, baseX: e.x, dive: false,
        grace: 0.7,
      });
    }
  }
}

function dropPowerup(s, x, y) {
  // weighted pick; EXTRA LIFE is the rarest drop in the game
  let total = 0;
  for (const k of POWERUP_KEYS) total += POWERUPS[k].weight;
  let roll = s.rng() * total;
  let kind = 'spread';
  for (const k of POWERUP_KEYS) {
    roll -= POWERUPS[k].weight;
    if (roll <= 0) { kind = k; break; }
  }
  s.powerups.push({ kind, x, y, vy: 70, t: 0 });
}

function fireOverdrive(s) {
  if (s.overdrive < OVERDRIVE_MAX || s.overdriveActive > 0) return;
  s.overdrive = 0;
  s.overdriveActive = 3;
  s.nova = 0.7;
  s.flash = 0.5;
  s.shake = 14;
  s.ebullets.length = 0;
  for (const e of [...s.enemies]) {
    e.hp -= 200;
    if (e.hp <= 0) killEnemy(s, e);
  }
  for (const a of [...s.asteroids]) {
    a.hp -= 200;
    if (a.hp <= 0) {
      s.asteroids.splice(s.asteroids.indexOf(a), 1);
      burst(s, a.x, a.y, '#b8b8d0', 12);
      s.score += 100 * mult(s);
    }
  }
  if (s.boss) {
    s.boss.hp -= 200;
    burst(s, s.boss.x, s.boss.y, '#ff2e63', 30, 320);
  }
  addFeed(s, 'OVERDRIVE DETONATED — screen cleared', '#ffffff');
}

function damagePlayer(s) {
  const p = s.player;
  if (p.invuln > 0 || s.overdriveActive > 0 || s.mode !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    burst(s, p.x, p.y, '#7dff6a', 20);
    addFeed(s, 'Shield absorbed the hit!', '#7dff6a');
    return;
  }
  s.lives--;
  s.combo = 0;
  s.comboTimer = 0;
  p.invuln = PLAYER.invulnAfterHit;
  s.shake = 16;
  s.flash = 0.35;
  burst(s, p.x, p.y, '#ff4d4d', 30, 300);
  addFeed(s, s.lives > 0 ? `Hull breach! ${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left` : 'SHIP DESTROYED', '#ff4d4d');
  if (s.lives <= 0) {
    p.alive = false;
    s.mode = 'gameover';
    if (s.score > s.best) s.best = s.score;
  }
}

function playerShoot(s) {
  const p = s.player;
  const cd = s.rapidT > 0 ? PLAYER.rapidCd : PLAYER.fireCd;
  if (p.fireCd > 0) return;
  p.fireCd = cd;
  s.stats.shots++;
  const spread = s.spreadT > 0 ? 3 : 1;
  const angles = spread === 3 ? [-0.16, 0, 0.16] : [0];
  for (const a of angles) {
    s.bullets.push({
      x: p.x, y: p.y - 18, vx: Math.sin(a) * PLAYER.bulletSpeed,
      vy: -Math.cos(a) * PLAYER.bulletSpeed, r: PLAYER.bulletR,
    });
  }
}

function enemyShoot(s, e, aimed = false) {
  const p = s.player;
  let vx = 0, vy = 190;
  if (aimed) {
    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    vx = (dx / d) * 260; vy = (dy / d) * 260;
  }
  s.ebullets.push({ x: e.x, y: e.y + e.r * 0.6, vx, vy, r: 5 });
}

// ---- main update: input is {mx, my, fire, overdrive, pause, restart, start} booleans
export function update(s, inp, dt) {
  dt = Math.min(dt, 0.05);
  s.time += dt;
  // starfield always drifts
  for (const st of s.stars) {
    st.y += st.z * 26 * dt;
    if (st.y > H) { st.y = -2; st.x = s.rng() * W; }
  }
  // particles + popups + feed always animate
  for (const pt of [...s.particles]) {
    pt.t += dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= 0.98; pt.vy *= 0.98;
    if (pt.t >= pt.life) s.particles.splice(s.particles.indexOf(pt), 1);
  }
  for (const pp of [...s.popups]) {
    pp.t += dt; pp.y -= 42 * dt;
    if (pp.t >= pp.life) s.popups.splice(s.popups.indexOf(pp), 1);
  }
  for (const f of s.feed) f.t += dt;
  s.shake = Math.max(0, s.shake - 40 * dt);
  s.flash = Math.max(0, s.flash - dt);
  s.nova = Math.max(0, s.nova - dt);
  if (s.messageT > 0) s.messageT -= dt;

  if (s.mode === 'title') {
    // attract mode: drifting enemies behind the title
    if (chance(s.rng, dt * 2)) {
      const type = pick(s.rng, ['drifter', 'weaver', 'splitter']);
      const def = ENEMIES[type];
      s.enemies.push({
        type, x: range(s.rng, 40, W - 40), y: -30, vx: 0, vy: def.speed * 0.6,
        hp: 99, maxHp: 99, r: def.r, t: 0, score: 0, fireT: 99,
        baseX: 0, dive: false,
      });
    }
    for (const e of [...s.enemies]) {
      e.t += dt; e.y += e.vy * dt;
      e.x = e.baseX + (e.type === 'weaver' ? Math.sin(e.t * 2.4) * 60 : 0);
      if (e.y > H + 40) s.enemies.splice(s.enemies.indexOf(e), 1);
    }
    if (inp.start) startGame(s);
    return;
  }
  if (s.mode === 'gameover') {
    if (inp.restart) startGame(s);
    return;
  }
  if (inp.pause && s.mode === 'playing') { s.mode = 'paused'; return; }
  if (s.mode === 'paused') {
    if (inp.pause || inp.start) s.mode = 'playing';
    return;
  }
  if (s.mode !== 'playing') return;

  const p = s.player;
  // --- player movement: keyboard, or pointer drag
  if (inp.mx !== 0 || inp.my !== 0) {
    p.x = clamp(p.x + inp.mx * PLAYER.speed * dt, 20, W - 20);
    p.y = clamp(p.y + inp.my * PLAYER.speed * dt, 80, H - 24);
  } else if (inp.px !== null && inp.py !== null) {
    p.x = clamp(p.x + (inp.px - p.x) * Math.min(1, dt * 14), 20, W - 20);
    p.y = clamp(p.y + (inp.py - p.y) * Math.min(1, dt * 14), 80, H - 24);
  }
  p.fireCd -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  s.spreadT = Math.max(0, s.spreadT - dt);
  s.rapidT = Math.max(0, s.rapidT - dt);
  s.magnetT = Math.max(0, s.magnetT - dt);
  s.overdriveActive = Math.max(0, s.overdriveActive - dt);
  // auto-fire is always on: an arcade game should always be shooting
  playerShoot(s);
  if (inp.overdrive) fireOverdrive(s);

  // --- combo timer
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) {
      if (s.combo >= 10) addFeed(s, `Combo x${s.combo} fizzled out`, '#9fd8ff');
      s.combo = 0;
    }
  }

  // --- wave flow
  if (s.waveState === 'idle') startWave(s, s.wave + 1);
  else if (s.waveState === 'spawning') {
    s.spawnT -= dt;
    const interval = Math.max(0.28, 0.9 - s.wave * 0.045) * (waveDef(s.wave).twist === 'swarm' ? 0.6 : 1);
    if (s.spawnT <= 0 && s.spawnQueue.length > 0) {
      spawnEnemy(s, s.spawnQueue.shift());
      s.spawnT = interval;
    }
    if (s.spawnQueue.length === 0 && s.enemies.length === 0 && !s.boss) {
      s.waveState = 'clear';
      s.waveT = 2.6;
      const bonus = 250 * s.wave * mult(s);
      s.score += bonus;
      popup(s, W / 2, H / 2 - 40, `WAVE CLEAR  +${bonus}`, '#7dff6a', 24);
      addFeed(s, `Wave ${s.wave} clear — bonus +${bonus}`, '#7dff6a');
    }
  } else if (s.waveState === 'clear') {
    s.waveT -= dt;
    if (s.waveT <= 0) { s.waveState = 'idle'; }
  }

  // --- boss behaviour: 3 attack patterns that rotate
  if (s.boss) {
    const b = s.boss;
    b.t += dt;
    b.patternT -= dt;
    b.x += b.vx * dt;
    if (b.x < 120 || b.x > W - 120) b.vx *= -1;
    b.y = 175 + Math.sin(b.t * 0.8) * 24;
    if (b.patternT <= 0) {
      b.pattern = (b.pattern + 1) % 3;
      b.patternT = 4;
      addFeed(s, b.pattern === 0 ? 'WARDEN: sweeping laser!' : b.pattern === 1 ? 'WARDEN: spiral barrage!' : 'WARDEN: calling minions!', '#ff2e63');
    }
    b.fireT -= dt;
    if (b.fireT <= 0) {
      if (b.pattern === 0) {
        for (let i = -2; i <= 2; i++) {
          s.ebullets.push({ x: b.x + i * 30, y: b.y + 50, vx: i * 70, vy: 230, r: 6 });
        }
        b.fireT = 0.9;
      } else if (b.pattern === 1) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + b.t;
          s.ebullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170 + 60, r: 5 });
        }
        b.fireT = 1.4;
      } else {
        b.fireT = 1.1;
      }
    }
    b.minionT -= dt;
    if (b.minionT <= 0) {
      b.minionT = 6;
      for (let i = 0; i < 2; i++) {
        s.enemies.push({
          type: 'mini', x: b.x + (i === 0 ? -70 : 70), y: b.y + 40,
          vx: 0, vy: 160, hp: 1, maxHp: 1, r: 9, t: 0, score: 25,
          fireT: 99, baseX: b.x, dive: false,
        });
      }
    }
    if (b.hp <= 0) {
      const pts = BOSS.score * mult(s);
      s.score += pts;
      popup(s, b.x, b.y, `BOSS DOWN  +${pts}`, '#ff2e63', 28);
      burst(s, b.x, b.y, '#ff2e63', 60, 420);
      burst(s, b.x, b.y, '#ffe14d', 40, 320);
      s.shake = 20;
      addFeed(s, `${b.name} destroyed! +${pts}`, '#ff2e63');
      s.boss = null;
      s.bossBar = 0;
      if (chance(s.rng, 0.7)) dropPowerup(s, W / 2, 200);
    }
  }

  // --- enemies: 6 distinct AIs
  for (const e of [...s.enemies]) {
    e.t += dt;
    const def = ENEMIES[e.type];
    if (e.type === 'drifter') {
      e.y += e.vy * dt;
    } else if (e.type === 'weaver') {
      e.y += e.vy * dt;
      e.x = e.baseX + Math.sin(e.t * 2.6) * 90;
    } else if (e.type === 'splitter') {
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 1.8) * 30 * dt;
    } else if (e.type === 'sniper') {
      if (e.y < 130) e.y += e.vy * dt;
      else {
        e.x += Math.sin(e.t * 1.1) * 46 * dt;
        e.fireT -= dt;
        if (e.fireT <= 0) { enemyShoot(s, e, true); e.fireT = range(s.rng, 1.6, 2.6); }
      }
    } else if (e.type === 'bomber') {
      if (e.dive && e.y > 60) {
        // lock on and dive at the player
        const dx = p.x - e.x, dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.vx = (dx / d) * 260; e.vy = (dy / d) * 260;
      }
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.y > H + 30 || e.x < -30 || e.x > W + 30) {
        s.enemies.splice(s.enemies.indexOf(e), 1);
        continue;
      }
    } else if (e.type === 'shielder') {
      e.y += e.vy * dt;
      e.x += Math.cos(e.t * 0.9) * 24 * dt;
    } else if (e.type === 'mini') {
      if (e.grace > 0) e.grace -= dt;
      else e.vy = Math.min(e.vy + 260 * dt, 200); // minis accelerate down after their pop
      e.y += e.vy * dt;
      e.x += e.vx * dt;
    }
    // drifters/weavers/splitters/shielders that leave the bottom re-enter
    // the fight from the top at higher waves instead of vanishing
    if (e.y > H + 40 && e.type !== 'bomber') {
      if (s.wave >= 6 && chance(s.rng, 0.5)) {
        e.y = -30; e.x = range(s.rng, 40, W - 40); e.baseX = e.x;
      } else {
        s.enemies.splice(s.enemies.indexOf(e), 1);
      }
    }
    // collision with player (minis still in spawn grace cannot hit)
    if (p.alive && !(e.grace > 0) && dist2(e.x, e.y, p.x, p.y) < (e.r + PLAYER.r) * (e.r + PLAYER.r)) {
      if (e.type === 'bomber') {
        burst(s, e.x, e.y, '#ff4d4d', 24, 300);
        s.enemies.splice(s.enemies.indexOf(e), 1);
      }
      damagePlayer(s);
    }
  }

  // --- asteroids (VOID STORM twist)
  for (const a of [...s.asteroids]) {
    a.t = (a.t || 0) + dt;
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.y > H + 50) { s.asteroids.splice(s.asteroids.indexOf(a), 1); continue; }
    if (p.alive && dist2(a.x, a.y, p.x, p.y) < (a.r + PLAYER.r) * (a.r + PLAYER.r)) {
      damagePlayer(s);
      s.asteroids.splice(s.asteroids.indexOf(a), 1);
      burst(s, a.x, a.y, '#b8b8d0', 16);
    }
  }

  // --- player bullets
  for (const b of [...s.bullets]) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < -20 || b.x < -20 || b.x > W + 20) {
      s.bullets.splice(s.bullets.indexOf(b), 1);
      continue;
    }
    let consumed = false;
    for (const e of [...s.enemies]) {
      if (dist2(b.x, b.y, e.x, e.y) < (e.r + b.r) * (e.r + b.r)) {
        e.hp -= 1;
        s.stats.hits++;
        burst(s, b.x, b.y, ENEMIES[e.type].color, 3, 120);
        if (e.hp <= 0) killEnemy(s, e);
        consumed = true;
        break;
      }
    }
    if (consumed) { s.bullets.splice(s.bullets.indexOf(b), 1); continue; }
    if (s.boss && dist2(b.x, b.y, s.boss.x, s.boss.y) < (s.boss.r + b.r) * (s.boss.r + b.r)) {
      s.boss.hp -= 1;
      s.stats.hits++;
      burst(s, b.x, b.y, '#ff2e63', 3, 120);
      s.bullets.splice(s.bullets.indexOf(b), 1);
      continue;
    }
    for (const a of [...s.asteroids]) {
      if (dist2(b.x, b.y, a.x, a.y) < (a.r + b.r) * (a.r + b.r)) {
        a.hp -= 1;
        s.stats.hits++;
        if (a.hp <= 0) {
          s.asteroids.splice(s.asteroids.indexOf(a), 1);
          burst(s, a.x, a.y, '#b8b8d0', 14);
          s.score += 100 * mult(s);
          popup(s, a.x, a.y, `+${100 * mult(s)}`, '#b8b8d0', 14);
        }
        s.bullets.splice(s.bullets.indexOf(b), 1);
        break;
      }
    }
  }

  // --- enemy bullets
  for (const b of [...s.ebullets]) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y > H + 20 || b.y < -20 || b.x < -20 || b.x > W + 20) {
      s.ebullets.splice(s.ebullets.indexOf(b), 1);
      continue;
    }
    if (p.alive && dist2(b.x, b.y, p.x, p.y) < (b.r + PLAYER.r - 2) * (b.r + PLAYER.r - 2)) {
      s.ebullets.splice(s.ebullets.indexOf(b), 1);
      damagePlayer(s);
    }
  }

  // --- power-ups
  for (const pu of [...s.powerups]) {
    pu.t += dt;
    if (s.magnetT > 0) {
      const dx = p.x - pu.x, dy = p.y - pu.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 260) { pu.x += (dx / d) * 320 * dt; pu.y += (dy / d) * 320 * dt; }
    }
    pu.y += pu.vy * dt;
    if (pu.y > H + 20) { s.powerups.splice(s.powerups.indexOf(pu), 1); continue; }
    if (p.alive && dist2(pu.x, pu.y, p.x, p.y) < (26 + PLAYER.r) * (26 + PLAYER.r)) {
      collectPowerup(s, pu);
      s.powerups.splice(s.powerups.indexOf(pu), 1);
    }
  }
}

function collectPowerup(s, pu) {
  const def = POWERUPS[pu.kind];
  popup(s, pu.x, pu.y - 10, def.label, def.color, 18);
  burst(s, pu.x, pu.y, def.color, 12, 180);
  if (pu.kind === 'spread') s.spreadT = def.dur;
  else if (pu.kind === 'rapid') s.rapidT = def.dur;
  else if (pu.kind === 'shield') s.player.shield = true;
  else if (pu.kind === 'magnet') s.magnetT = def.dur;
  else if (pu.kind === 'bomb') fireOverdriveFree(s);
  else if (pu.kind === 'overdrive') s.overdrive = clamp(s.overdrive + 50, 0, OVERDRIVE_MAX);
  else if (pu.kind === 'life') { s.lives = Math.min(s.lives + 1, 5); }
  addFeed(s, `Picked up ${def.label}`, def.color);
}

function fireOverdriveFree(s) {
  // NOVA BOMB: same screen clear as OVERDRIVE, without needing the meter
  s.nova = 0.7; s.flash = 0.4; s.shake = 12;
  s.ebullets.length = 0;
  for (const e of [...s.enemies]) { e.hp -= 200; if (e.hp <= 0) killEnemy(s, e); }
  if (s.boss) s.boss.hp -= 200;
}

function startGame(s) {
  const keepBest = Math.max(s.best, s.score);
  const fresh = createState(s.seed + 1, keepBest);
  // preserve the starfield so the background does not jump
  fresh.stars = s.stars;
  fresh.nebulas = s.nebulas;
  Object.keys(fresh).forEach((k) => { s[k] = fresh[k]; });
  s.mode = 'playing';
  s.waveState = 'idle';
  addFeed(s, 'Good luck, pilot. The void is hungry.', '#9fd8ff');
}
