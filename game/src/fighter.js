// fighter.js: one fighter's body and state machine.
// States: idle, walk, jump, block, attack, hit, down, win. An attack runs
// startup -> active -> recovery; only the active frames can land a hit.
import { ARENA, FIGHTERS, MATCH, MOVES } from './config.js';

export function makeFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    defId,
    def,
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    health: MATCH.startHealth,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateFrame: 0,
    move: null, // active move key: jab | kick | special
    moveFrame: 0,
    hasHit: false,
    blocking: false,
    grounded: true,
    walkCycle: 0,
  };
}

export function fighterHitbox(f) {
  const half = f.def.width / 2;
  return { left: f.x - half, right: f.x + half, top: f.y - f.def.height, bottom: f.y };
}

// Start a move. Returns false when the fighter cannot act right now.
export function startMove(f, moveKey) {
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'down' || f.state === 'win') return false;
  if (moveKey === 'special' && f.meter < MATCH.specialCost) return false;
  if (moveKey === 'special') f.meter -= MATCH.specialCost;
  f.move = moveKey;
  f.moveFrame = 0;
  f.hasHit = false;
  f.state = 'attack';
  f.stateFrame = 0;
  return true;
}

// Advance one 60fps step of the fighter's own state (not the match).
export function stepFighter(f, dt) {
  f.stateFrame++;
  if (f.state === 'attack' && f.move) {
    f.moveFrame++;
    const m = MOVES[f.move];
    const total = m.startup + m.active + m.recovery;
    if (f.moveFrame >= total) {
      f.move = null;
      f.state = f.grounded ? 'idle' : 'jump';
      f.stateFrame = 0;
    }
  } else if (f.state === 'hit') {
    if (f.stateFrame >= 12) { f.state = f.grounded ? 'idle' : 'jump'; f.stateFrame = 0; }
  }
  // Gravity and floor.
  if (!f.grounded) {
    f.vy += 2100 * dt;
    f.y += f.vy * dt;
    if (f.y >= ARENA.floorY) {
      f.y = ARENA.floorY;
      f.vy = 0;
      f.grounded = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; }
    }
  }
  // Walls.
  if (f.x < ARENA.leftWall) f.x = ARENA.leftWall;
  if (f.x > ARENA.rightWall) f.x = ARENA.rightWall;
}

// Is this fighter in the active frames of an attack right now?
export function attackIsActive(f) {
  if (f.state !== 'attack' || !f.move) return false;
  const m = MOVES[f.move];
  return f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
}

// The reach wedge of the current attack, for drawing and for hit tests.
export function attackReach(f) {
  if (!f.move) return null;
  const m = MOVES[f.move];
  const bonus = f.move === 'jab' ? (f.def.jabRangeBonus || 0) : 0;
  const range = m.range + bonus;
  const front = f.x + f.facing * (f.def.width / 2);
  return {
    from: front,
    to: front + f.facing * range,
    y: f.y - f.def.height * 0.55,
    range,
  };
}
