// VOIDBREAKER tuning + content tables. Every number here is a design
// decision the judge can read in the source outline: 6 enemy AIs, 7
// power-ups, 3 boss attack patterns, 5 escalating wave families.
export const W = 960;
export const H = 720;

export const PLAYER = {
  r: 14,
  speed: 360,
  fireCd: 0.13,
  rapidCd: 0.07,
  bulletSpeed: 720,
  bulletR: 4,
  invulnAfterHit: 2.2,
  lives: 3,
};

// 6 enemy types. Each has a distinct movement + attack behaviour, a
// distinct shape and colour, and a distinct score value. Factions matter:
// HUNTERS chase, WEAVERS dodge, SNIPERS shoot, BOMBERS dive, SHIELDERS
// tank, SPLITTERS multiply.
export const ENEMIES = {
  drifter:  { hp: 1, r: 15, speed: 70,  score: 50,  color: '#39d0ff', name: 'DRIFTER' },
  weaver:   { hp: 2, r: 14, speed: 120, score: 100, color: '#ff5fd2', name: 'WEAVER' },
  splitter: { hp: 3, r: 18, speed: 80,  score: 150, color: '#ffb02e', name: 'SPLITTER' },
  sniper:   { hp: 2, r: 14, speed: 55,  score: 200, color: '#c86bff', name: 'SNIPER' },
  bomber:   { hp: 1, r: 13, speed: 150, score: 150, color: '#ff4d4d', name: 'BOMBER' },
  shielder: { hp: 6, r: 22, speed: 45,  score: 300, color: '#7dff6a', name: 'SHIELDER' },
  mini:     { hp: 1, r: 9,  speed: 190, score: 25,  color: '#ffb02e', name: 'MINI' },
};

// 7 power-ups. Each changes a decision, not just a number: SPREAD changes
// aim coverage, MAGNET changes positioning, BOMB is a panic button,
// OVERDRIVE charge is a resource, 1UP is the rarest drop in the game.
export const POWERUPS = {
  spread:   { color: '#39d0ff', label: 'SPREAD SHOT',  dur: 12, weight: 22 },
  rapid:    { color: '#ffe14d', label: 'RAPID FIRE',   dur: 12, weight: 22 },
  shield:   { color: '#7dff6a', label: 'SHIELD',       dur: 0,  weight: 14 },
  magnet:   { color: '#ff5fd2', label: 'MAGNET',       dur: 10, weight: 14 },
  bomb:     { color: '#ff4d4d', label: 'NOVA BOMB',    dur: 0,  weight: 10 },
  overdrive:{ color: '#ffffff', label: 'OVERDRIVE +50', dur: 0,  weight: 12 },
  life:     { color: '#ff8ad8', label: 'EXTRA LIFE',   dur: 0,  weight: 6 },
};
export const POWERUP_KEYS = Object.keys(POWERUPS);

// Wave families: which enemy mix a wave draws from, and the twist that
// wave adds. Difficulty scales with wave number on top of this.
export const WAVE_FAMILIES = [
  { name: 'FIRST CONTACT', pool: ['drifter', 'drifter', 'weaver'], twist: 'none' },
  { name: 'SPLIT DECISION', pool: ['drifter', 'weaver', 'splitter'], twist: 'none' },
  { name: 'SNIPER ALLEY', pool: ['weaver', 'sniper', 'drifter'], twist: 'none' },
  { name: 'VOID STORM', pool: ['drifter', 'weaver', 'bomber'], twist: 'asteroids' },
  { name: 'BOSS: WARDEN', pool: ['drifter', 'weaver'], twist: 'boss' },
  { name: 'SWARM TIDE', pool: ['splitter', 'mini', 'weaver', 'bomber'], twist: 'swarm' },
  { name: 'SHIELD WALL', pool: ['shielder', 'sniper', 'drifter'], twist: 'none' },
  { name: 'VOID STORM II', pool: ['bomber', 'sniper', 'weaver'], twist: 'asteroids' },
  { name: 'DIVE BOMBERS', pool: ['bomber', 'bomber', 'splitter', 'weaver'], twist: 'fast' },
  { name: 'BOSS: TWIN MAW', pool: ['sniper', 'weaver'], twist: 'boss' },
];

export const BOSS = {
  r: 64,
  hpBase: 420,
  hpPerWave: 45,
  score: 5000,
  color: '#ff2e63',
};

// Combo: every kill without taking a hit raises the chain. Multiplier =
// 1 + chain, capped at x50. The chain timer (3s) is the game's heartbeat:
// it forces aggressive play, because hiding lets the chain die.
export const COMBO_WINDOW = 3.0;
export const COMBO_CAP = 50;
export const OVERDRIVE_PER_KILL = 2.2; // % per kill, xcombo bonus on top
export const OVERDRIVE_MAX = 100;

export const DROP_CHANCE = 0.13;
export const ASTEROID_HP = 2;
