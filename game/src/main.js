// main.js: bootstrap and the game loop. Screens: menu, fight, paused.
// The loop runs fixed 1/60 steps so the fight plays the same on any
// machine. ?shot=cover|menu|special|ko stages one frozen scene for the
// entry's screenshots and renders it with the game's own code.
import { makeMatch, stepMatch } from './engine.js';
import { makeAi } from './ai.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { draw } from './render.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = makeAudio();
const input = makeInput(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let screen = 'menu';
let match = null;
let ai = null;
let mode = 'versus';
let paused = false;
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;
const menuMatch = makeMatch('versus');

function startMatch(nextMode) {
  mode = nextMode;
  match = makeMatch(nextMode);
  ai = makeAi(nextMode === 'cpu' ? 7 : 11);
  screen = 'fight';
  paused = false;
  audio.unlock();
  audio.select();
}

if (shotName) {
  const scene = buildShotScene(shotName);
  screen = scene.screen;
  match = scene.match;
  if (match) {
    mode = match.mode;
    ai = makeAi(11);
  }
}

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (shotName) {
    // Frozen scene: render once per frame, never step.
    draw(ctx, screen, match || menuMatch, input.mouse, now);
    window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    acc -= STEP;
    guard++;
    step(now);
  }
  if (guard === 5) acc = 0;
  draw(ctx, paused ? 'paused' : screen, match || menuMatch, input.mouse, now);
  requestAnimationFrame(frame);
}

function step(now) {
  void now;
  // Global keys.
  if (input.wasPressed('KeyM')) {
    audio.toggleMute();
    input.consume('KeyM');
  }
  if (screen === 'menu') {
    const choice = input.menuChoice();
    if (choice) { startMatch(choice); return; }
    if (input.wasPressed('Digit1')) { startMatch('versus'); return; }
    if (input.wasPressed('Digit2')) { startMatch('cpu'); return; }
    input.read();
    return;
  }
  if (input.wasPressed('KeyP')) {
    paused = !paused;
    input.consume('KeyP');
  }
  if (paused) { input.read(); return; }
  if (input.wasPressed('KeyR') && match && match.phase === 'matchEnd') {
    startMatch(mode);
    return;
  }
  if (input.wasPressed('Escape')) {
    screen = 'menu';
    match = null;
    input.consume('Escape');
    return;
  }
  if (!match) return;
  const keys = input.read();
  let p2 = keys.p2;
  if (mode === 'cpu') p2 = ai.decide(match.p2, match.p1);
  stepMatch(match, { p1: keys.p1, p2 }, audio);
  if (match.phase === 'matchEnd' && match.matchWinner) {
    // The winner banner stays until R restarts the match.
  }
}

canvas.focus();
requestAnimationFrame(frame);
