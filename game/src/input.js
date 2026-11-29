// input.js: keyboard state plus mouse position, in game coordinates.
// Attack keys fire on the press edge, movement keys are held.
import { KEYS } from './config.js';
import { menuButtons } from './render.js';

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: -1, y: -1, clicked: false, clickX: 0, clickY: 0 };

  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (720 / r.height) };
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    mouse.x = p.x; mouse.y = p.y;
  });
  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    mouse.clicked = true;
    mouse.clickX = p.x; mouse.clickY = p.y;
  });

  function readPlayer(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      jump: held.has(map.jump),
      block: held.has(map.block),
      jab: pressed.has(map.jab),
      kick: pressed.has(map.kick),
      special: pressed.has(map.special),
    };
  }

  return {
    mouse,
    // Consume the edge presses after one step so a jab fires once.
    read() {
      const out = { p1: readPlayer(KEYS.p1), p2: readPlayer(KEYS.p2) };
      pressed.clear();
      return out;
    },
    menuChoice() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      for (const b of menuButtons()) {
        if (mouse.clickX >= b.x && mouse.clickX <= b.x + b.w && mouse.clickY >= b.y && mouse.clickY <= b.y + b.h) {
          return b.id;
        }
      }
      return null;
    },
    wasPressed(code) { return pressed.has(code); },
    consume(code) { pressed.delete(code); },
  };
}
