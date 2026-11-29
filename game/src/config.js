// config.js: every number the fight runs on, in one place.
// Ranges, damage and recovery are the match-up: Kira is fast with long reach
// and light hits, Bram is slow with short reach and heavy hits.
export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 600,
  leftWall: 70,
  rightWall: 1210,
};

export const MATCH = {
  roundSeconds: 60,
  roundsToWin: 2,
  startHealth: 100,
  meterMax: 100,
  specialCost: 50,
  walkSpeed: 260,
  jumpSpeed: 720,
  gravity: 2100,
};

// Move table. range is measured from the attacker's chest to the hit edge.
// startup/active/recovery are frames at 60fps. chip is the damage a block takes.
export const MOVES = {
  jab:    { name: 'Jab',    damage: 6,  chip: 1, range: 78,  startup: 5,  active: 3, recovery: 9,  knockback: 60,  hitstop: 4, meterGain: 8 },
  kick:   { name: 'Tendang', damage: 10, chip: 2, range: 104, startup: 9,  active: 4, recovery: 16, knockback: 150, hitstop: 6, meterGain: 12 },
  special:{ name: 'Jurus',  damage: 14, chip: 3, range: 9999, startup: 12, active: 40, recovery: 22, knockback: 220, hitstop: 7, meterGain: 0 },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Si Bilah Bara',
    color: '#ff7a2f',
    dark: '#c24e12',
    light: '#ffb37a',
    height: 168,
    width: 52,
    speedMul: 1.12,
    damageMul: 1.0,
    jabRangeBonus: 12,
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Si Tinju Batu',
    color: '#2fd4c0',
    dark: '#14857a',
    light: '#8ff0e2',
    height: 150,
    width: 78,
    speedMul: 0.88,
    damageMul: 1.25,
    jabRangeBonus: 0,
  },
};

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', special: 'Slash' },
};
