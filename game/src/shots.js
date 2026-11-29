// shots.js: staged scenes for the entry's own screenshots. Each scene sets
// a deterministic match state and steps it a fixed number of frames, so the
// render is the game's own code at a chosen moment, not a composite.
// The scenes are also reachable in normal play through ?shot=, and change
// nothing about the versus or CPU modes.
import { makeMatch, resetRound, stepMatch } from './engine.js';
import { makeAi } from './ai.js';
import { startMove } from './fighter.js';

function noopAudio() {
  return { bell() {}, jab() {}, kick() {}, block() {}, special() {}, ko() {}, select() {} };
}

// Step the match with both fighters idle until the intro banner clears.
function skipIntro(m, audio) {
  const idle = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  for (let i = 0; i < 95; i++) stepMatch(m, { p1: idle, p2: idle }, audio);
}

export function buildShotScene(name) {
  const audio = noopAudio();
  if (name === 'menu') return { screen: 'menu', match: null };
  const m = makeMatch('versus');
  const idle = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  skipIntro(m, audio);

  if (name === 'cover') {
    // Mid-fight: both hurt, Kira's fireball crossing the middle, sparks on Bram.
    m.p1.health = 62; m.p2.health = 48;
    m.p1.meter = 30; m.p2.meter = 80;
    m.timer = 41 * 60;
    m.p1.x = 520; m.p2.x = 780;
    m.p1.y = 600; m.p2.y = 600;
    startMove(m.p1, 'special');
    m.projectiles.push({ owner: m.p1, x: 640, y: 600 - 92, vx: 520, life: 90, color: m.p1.def.color });
    startMove(m.p2, 'kick');
    m.p2.moveFrame = 10; // active frames, leg out
    for (let i = 0; i < 6; i++) stepMatch(m, { p1: idle, p2: idle }, audio);
    m.p1.state = 'attack'; m.p1.move = 'special'; m.p1.moveFrame = 14;
    m.p2.state = 'attack'; m.p2.move = 'kick'; m.p2.moveFrame = 11;
    m.projectiles = [{ owner: m.p1, x: 660, y: 600 - 92, vx: 520, life: 84, color: m.p1.def.color }];
    m.particles.push(
      { x: 700, y: 500, vx: 120, vy: -80, life: 20, maxLife: 32, color: '#ffd76a', size: 6 },
      { x: 716, y: 512, vx: -60, vy: -140, life: 24, maxLife: 32, color: '#ffd76a', size: 5 },
      { x: 690, y: 520, vx: 40, vy: -60, life: 18, maxLife: 32, color: '#ff7a2f', size: 4 },
    );
    return { screen: 'fight', match: m };
  }

  if (name === 'special') {
    // Kira's special at full meter, range wedge lit, Bram blocking.
    m.p1.health = 84; m.p2.health = 71;
    m.p1.meter = 100; m.p2.meter = 45;
    m.timer = 52 * 60;
    m.p1.x = 500; m.p2.x = 760;
    m.p2.blocking = true; m.p2.state = 'block';
    startMove(m.p1, 'special');
    m.p1.moveFrame = 13;
    m.projectiles.push({ owner: m.p1, x: 600, y: 600 - 92, vx: 520, life: 88, color: m.p1.def.color });
    for (let i = 0; i < 3; i++) stepMatch(m, { p1: idle, p2: { ...idle, block: true } }, audio);
    m.p1.state = 'attack'; m.p1.move = 'special'; m.p1.moveFrame = 15;
    m.p2.state = 'block'; m.p2.blocking = true;
    m.projectiles = [{ owner: m.p1, x: 616, y: 600 - 92, vx: 520, life: 85, color: m.p1.def.color }];
    return { screen: 'fight', match: m };
  }

  if (name === 'ko') {
    // Round over: Bram down, Kira in the win pose, K.O. banner up.
    m.p1.health = 54; m.p2.health = 0;
    m.p1.meter = 20; m.p2.meter = 10;
    m.timer = 33 * 60;
    m.p1.roundsWon = 1; m.p2.roundsWon = 0;
    m.p1.x = 500; m.p2.x = 880;
    m.p1.state = 'win'; m.p1.stateFrame = 40;
    m.p2.state = 'down'; m.p2.stateFrame = 40;
    m.phase = 'roundEnd'; m.phaseFrame = 60;
    m.banner = 'K.O.';
    m.winner = m.p1;
    m.particles.push(
      { x: 820, y: 520, vx: 100, vy: -120, life: 22, maxLife: 32, color: '#ffd76a', size: 6 },
      { x: 800, y: 500, vx: -80, vy: -160, life: 26, maxLife: 32, color: '#ffd76a', size: 5 },
      { x: 840, y: 540, vx: 60, vy: -60, life: 20, maxLife: 32, color: '#ff7a2f', size: 4 },
    );
    return { screen: 'fight', match: m };
  }

  return { screen: 'menu', match: null };
}
