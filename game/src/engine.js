// engine.js: the match itself. Fixed 60fps steps, one job: turn two
// fighters' inputs into a round that ends with a winner.
// Hit-stop freezes both fighters for a few frames on a landed hit so the
// impact reads. Projectiles carry the special across the screen.
import { ARENA, MATCH, MOVES } from './config.js';
import { makeFighter, stepFighter, startMove } from './fighter.js';
import { resolveAttack } from './moves.js';
import { applyHit } from './moves.js';
import { makeRng } from './rng.js';

export function makeMatch(mode) {
  const rng = makeRng(20261129);
  const p1 = makeFighter('kira', 440, 1);
  const p2 = makeFighter('bram', 840, -1);
  return {
    mode, // 'versus' | 'cpu'
    rng,
    p1,
    p2,
    round: 1,
    timer: MATCH.roundSeconds * 60, // frames
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseFrame: 0,
    banner: 'RONDE 1',
    hitstop: 0,
    shake: 0,
    projectiles: [],
    particles: [],
    winner: null,
    matchWinner: null,
    timeUp: false,
  };
}

export function resetRound(m) {
  const p1 = m.p1, p2 = m.p2;
  p1.x = 440; p1.y = ARENA.floorY; p1.vx = 0; p1.vy = 0; p1.facing = 1;
  p1.health = MATCH.startHealth; p1.state = 'idle'; p1.stateFrame = 0; p1.move = null;
  p2.x = 840; p2.y = ARENA.floorY; p2.vx = 0; p2.vy = 0; p2.facing = -1;
  p2.health = MATCH.startHealth; p2.state = 'idle'; p2.stateFrame = 0; p2.move = null;
  m.timer = MATCH.roundSeconds * 60;
  m.phase = 'intro';
  m.phaseFrame = 0;
  m.banner = `RONDE ${m.round}`;
  m.hitstop = 0;
  m.shake = 0;
  m.projectiles = [];
  m.particles = [];
  m.winner = null;
  m.timeUp = false;
}

function spawnSparks(m, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = m.rng() * Math.PI * 2;
    const v = speed * (0.4 + m.rng() * 0.8);
    m.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
      life: 18 + Math.floor(m.rng() * 14), maxLife: 32, color,
      size: 3 + m.rng() * 5,
    });
  }
}

function makeFx(m, audio) {
  return {
    onHit(att, def, move) {
      m.hitstop = move.hitstop;
      m.shake = move.damage >= 10 ? 7 : 4;
      const x = def.x - Math.sign(def.x - att.x) * 10;
      spawnSparks(m, x, def.y - def.def.height * 0.6, '#ffd76a', move.damage >= 10 ? 16 : 10, 320);
      if (move.damage >= 10) audio.kick(); else audio.jab();
    },
    onBlock(att, def, move) {
      const x = def.x + def.facing * (def.def.width / 2);
      spawnSparks(m, x, def.y - def.def.height * 0.6, '#9fd8ff', 6, 180);
      audio.block();
    },
    onKo(att, def) {
      m.shake = 14;
      spawnSparks(m, def.x, def.y - def.def.height * 0.5, '#ffd76a', 30, 420);
      audio.ko();
    },
  };
}

function endRound(m, audio) {
  const p1 = m.p1, p2 = m.p2;
  let winner = null;
  if (p1.health <= 0 && p2.health <= 0) winner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);
  else if (p1.health <= 0) winner = p2;
  else if (p2.health <= 0) winner = p1;
  else if (m.timeUp) winner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);
  m.winner = winner;
  if (winner) winner.roundsWon++;
  const loser = winner === p1 ? p2 : winner === p2 ? p1 : null;
  if (loser) { loser.state = 'down'; loser.stateFrame = 0; loser.move = null; }
  if (winner) { winner.state = 'win'; winner.stateFrame = 0; winner.move = null; }
  m.phase = 'roundEnd';
  m.phaseFrame = 0;
  m.banner = winner ? 'K.O.' : 'SERI';
  if (winner && winner.roundsWon >= MATCH.roundsToWin) {
    m.matchWinner = winner;
    m.phase = 'matchEnd';
  }
  void audio;
}

function stepProjectiles(m, fx) {
  for (const pr of m.projectiles) {
    pr.x += pr.vx;
    pr.life--;
    if (m.rng() < 0.6) {
      m.particles.push({ x: pr.x, y: pr.y + (m.rng() - 0.5) * 20, vx: -pr.vx * 0.1, vy: -40, life: 12, maxLife: 12, color: pr.color, size: 3 + m.rng() * 3 });
    }
    const target = pr.owner === m.p1 ? m.p2 : m.p1;
    const half = target.def.width / 2;
    const hitX = pr.x > target.x - half - 14 && pr.x < target.x + half + 14;
    const hitY = Math.abs(pr.y - (target.y - target.def.height * 0.55)) < 90;
    if (hitX && hitY && target.state !== 'down') {
      pr.life = 0;
      applyHit(pr.owner, target, 'special', fx);
    }
  }
  m.projectiles = m.projectiles.filter((pr) => pr.life > 0 && pr.x > 0 && pr.x < ARENA.width);
}

function stepParticles(m) {
  for (const pt of m.particles) {
    pt.x += pt.vx / 60;
    pt.y += pt.vy / 60;
    pt.vy += 500 / 60;
    pt.life--;
  }
  m.particles = m.particles.filter((pt) => pt.life > 0);
}

// One fixed step. inputs: { p1: {left,right,jump,block,jab,kick,special}, p2: {...} }
// Each field is a boolean held this step; edge presses arrive as jabPressed etc.
export function stepMatch(m, inputs, audio) {
  const fx = makeFx(m, audio);
  m.phaseFrame++;
  if (m.shake > 0) m.shake *= 0.86;

  if (m.phase === 'intro') {
    if (m.phaseFrame === 1) audio.bell();
    if (m.phaseFrame > 90) { m.phase = 'fight'; m.phaseFrame = 0; m.banner = ''; }
    stepParticles(m);
    return;
  }
  if (m.phase === 'roundEnd') {
    stepParticles(m);
    if (m.phaseFrame > 150) {
      m.round++;
      resetRound(m);
    }
    return;
  }
  if (m.phase === 'matchEnd') {
    stepParticles(m);
    return;
  }

  // Fight phase.
  if (m.hitstop > 0) { m.hitstop--; stepParticles(m); return; }
  if (m.timer > 0) m.timer--;
  if (m.timer === 0) { m.timeUp = true; endRound(m, audio); return; }

  const pair = [[m.p1, inputs.p1], [m.p2, inputs.p2]];
  for (const [f, inp] of pair) {
    const foe = f === m.p1 ? m.p2 : m.p1;
    f.facing = f.x < foe.x ? 1 : -1;
    if (f.state === 'hit' || f.state === 'down' || f.state === 'win') continue;
    // Movement, only when not mid-attack.
    if (f.state !== 'attack') {
      const speed = MATCH.walkSpeed * f.def.speedMul;
      let vx = 0;
      if (inp.left) vx -= speed;
      if (inp.right) vx += speed;
      f.x += (vx * 1) / 60;
      f.blocking = !!inp.block && f.grounded;
      f.state = f.blocking ? 'block' : (vx !== 0 ? 'walk' : 'idle');
      if (vx !== 0) f.walkCycle += 0.25;
      if (inp.jump && f.grounded) {
        f.vy = -MATCH.jumpSpeed;
        f.grounded = false;
        f.state = 'jump';
      }
      if (inp.jab) {
        startMove(f, 'jab');
      } else if (inp.kick) {
        startMove(f, 'kick');
      } else if (inp.special) {
        if (startMove(f, 'special')) {
          m.projectiles.push({
            owner: f,
            x: f.x + f.facing * 60,
            y: f.y - f.def.height * 0.55,
            vx: f.facing * 520,
            life: 90,
            color: f.def.color,
          });
          audio.special();
        }
      }
    }
    stepFighter(f, 1 / 60);
  }

  // Resolve melee hits after both fighters moved.
  resolveAttack(m.p1, m.p2, fx);
  resolveAttack(m.p2, m.p1, fx);
  stepProjectiles(m, fx);
  stepParticles(m);

  if (m.p1.health <= 0 || m.p2.health <= 0) endRound(m, audio);
}
