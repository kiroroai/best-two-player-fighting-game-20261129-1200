// render.js: every pixel the game shows. One canvas, vector-drawn fighters,
// no image assets. The dusk gradient exists for one reason: it pushes the
// stage back so the two fighters read first at a glance.
import { ARENA, MATCH } from './config.js';
import { attackReach } from './fighter.js';

const W = 1280, H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Dusk sky: plum above, amber at the horizon. Fighters stand on the floor.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, '#1b0f2a');
  sky.addColorStop(0.55, '#3a1c44');
  sky.addColorStop(1, '#c96f2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, ARENA.floorY);
  // Low sun, off to the side so it never sits behind the fighters.
  ctx.fillStyle = '#f7c46a';
  ctx.beginPath(); ctx.arc(1120, 400, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(247,196,106,0.25)';
  ctx.beginPath(); ctx.arc(1120, 400, 62, 0, Math.PI * 2); ctx.fill();
  // Market stalls in the middle distance: striped awnings fill the sky band
  // without fighting the fighters, who stand in front of them.
  for (const [x, w] of [[60, 300], [420, 260], [900, 280]]) {
    ctx.fillStyle = '#2c1538';
    ctx.fillRect(x, 430, w, 60);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#5a2c3a' : '#e8a33d';
      ctx.fillRect(x + i * (w / 6), 408, w / 6, 24);
    }
    ctx.fillStyle = 'rgba(232,163,61,0.5)';
    ctx.fillRect(x, 428, w, 4);
  }
  // Rooftop silhouettes.
  ctx.fillStyle = '#221031';
  for (const [x, w, h] of [[0, 220, 120], [180, 260, 90], [820, 240, 110], [1060, 220, 130]]) {
    ctx.fillRect(x, ARENA.floorY - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floorY - h); ctx.lineTo(x + w / 2, ARENA.floorY - h - 46); ctx.lineTo(x + w, ARENA.floorY - h);
    ctx.closePath(); ctx.fill();
  }
  // Lantern string: the one warm glow on the screen.
  ctx.strokeStyle = '#0f0818';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 108); ctx.quadraticCurveTo(640, 168, 1280, 108); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 140;
    const y = 108 + Math.sin((x / 1280) * Math.PI) * 52 + Math.sin(t / 900 + i) * 2;
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c96f2e';
    ctx.fillRect(x - 9, y + 30, 18, 5);
    ctx.fillStyle = 'rgba(232,163,61,0.18)';
    ctx.beginPath(); ctx.arc(x, y + 16, 30, 0, Math.PI * 2); ctx.fill();
  }
  // Floor: wooden boards, warm under the lantern light.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(0, ARENA.floorY, W, H - ARENA.floorY);
  ctx.fillStyle = '#6b4527';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, ARENA.floorY + i * 20, W, 9);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, ARENA.floorY, W, 4);
  // Centre mark.
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(636, ARENA.floorY + 8, 8, 104);
}

function drawReachWedge(ctx, f) {
  const reach = attackReach(f);
  if (!reach || f.state !== 'attack') return;
  // The drawn wedge is capped: a special's real range is the whole screen,
  // but the picture only needs to show the reach in front of the fighter.
  const cap = 340;
  const shown = Math.min(reach.range, cap);
  const to = reach.from + f.facing * shown;
  const active = f.moveFrame >= 5;
  ctx.save();
  ctx.globalAlpha = active ? 0.30 : 0.13;
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  const y = reach.y;
  const dir = f.facing;
  ctx.moveTo(reach.from, y - 46);
  ctx.lineTo(to, y - 58);
  ctx.lineTo(to, y + 10);
  ctx.lineTo(reach.from, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = f.def.color;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(reach.from, y); ctx.lineTo(to, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawFighter(ctx, f, t) {
  const def = f.def;
  const h = def.height;
  const bob = f.state === 'idle' ? Math.sin(t / 300 + (f.defId === 'kira' ? 0 : 2)) * 2 : 0;
  const lean = f.state === 'hit' ? -f.facing * 14 : f.state === 'block' ? -f.facing * 4 : 0;
  const flash = f.state === 'hit' && f.stateFrame < 6;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  // Fighters render 1.25x their hitbox so they read at a glance in a
  // screenshot; the hitbox stays the smaller, fair size.
  ctx.scale(1.25, 1.25);
  if (f.state === 'down') {
    // Lying flat on the floor, head away from the winner.
    ctx.rotate(-f.facing * Math.PI / 2);
    ctx.translate(0, -h * 0.5);
  } else {
    ctx.rotate((lean * Math.PI) / 360);
  }
  const body = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.dark;
  const light = flash ? '#ffffff' : def.light;

  if (f.defId === 'kira') {
    // Slim blade fighter: long coat, scarf trailing behind.
    ctx.fillStyle = flash ? '#ffffff' : '#8a2f16';
    ctx.beginPath(); // trailing scarf
    ctx.moveTo(-f.facing * 8, -h + 26);
    ctx.quadraticCurveTo(-f.facing * (44 + Math.sin(t / 200) * 6), -h + 18, -f.facing * 52, -h + 34);
    ctx.lineTo(-f.facing * 46, -h + 44);
    ctx.quadraticCurveTo(-f.facing * 26, -h + 38, -f.facing * 8, -h + 40);
    ctx.closePath(); ctx.fill();
    // Legs.
    ctx.fillStyle = dark;
    const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 12 : 0;
    ctx.fillRect(-14 + step, -52, 12, 52);
    ctx.fillRect(2 - step, -52, 12, 52);
    // Long coat.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-20, -118); ctx.lineTo(20, -118); ctx.lineTo(26, -46); ctx.lineTo(-26, -46);
    ctx.closePath(); ctx.fill();
    // Belt.
    ctx.fillStyle = '#f7ead2';
    ctx.fillRect(-21, -84, 42, 6);
    // Head.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(0, -138, 17, 0, Math.PI * 2); ctx.fill();
    // Hair and headband.
    ctx.fillStyle = '#241530';
    ctx.beginPath(); ctx.arc(0, -142, 17, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-17, -146, 34, 5);
    ctx.fillStyle = def.color;
    ctx.fillRect(-17, -141, 34, 4);
    // Arms. Jab extends the blade arm; special raises both.
    ctx.fillStyle = light;
    if (f.state === 'attack' && f.move === 'jab') {
      ctx.fillRect(f.facing * 10, -112, f.facing * 58, 10);
      ctx.fillStyle = '#f7ead2'; // blade
      ctx.beginPath();
      ctx.moveTo(f.facing * 68, -116); ctx.lineTo(f.facing * 108, -107); ctx.lineTo(f.facing * 68, -102);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-22, -112, 12, 10);
    } else if (f.state === 'attack' && f.move === 'special') {
      ctx.fillRect(f.facing * 8, -118, f.facing * 40, 10);
      ctx.fillRect(-f.facing * 8, -118, -f.facing * 30, 10);
    } else if (f.state === 'block') {
      ctx.fillRect(f.facing * 6, -118, 12, 44);
      ctx.fillRect(-f.facing * 18, -112, 12, 34);
    } else {
      ctx.fillRect(f.facing * 8, -112, 12, 42);
      ctx.fillRect(-f.facing * 20, -112, 12, 42);
    }
  } else {
    // Broad stone-fist fighter: wide torso, big gloves.
    ctx.fillStyle = dark;
    const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : 0;
    ctx.fillRect(-26 + step, -46, 20, 46);
    ctx.fillRect(6 - step, -46, 20, 46);
    // Wide torso.
    ctx.fillStyle = body;
    rr(ctx, -38, -112, 76, 70, 14); ctx.fill();
    // Chest plate.
    ctx.fillStyle = light;
    rr(ctx, -30, -104, 60, 26, 8); ctx.fill();
    // Head.
    ctx.fillStyle = '#d9a06a';
    ctx.beginPath(); ctx.arc(0, -128, 18, 0, Math.PI * 2); ctx.fill();
    // Headband.
    ctx.fillStyle = def.color;
    ctx.fillRect(-18, -140, 36, 6);
    // Big gloves.
    ctx.fillStyle = dark;
    if (f.state === 'attack' && (f.move === 'jab' || f.move === 'kick')) {
      ctx.beginPath(); ctx.arc(f.facing * 58, -84, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(f.facing * 8, -92, f.facing * 44, 16);
      ctx.beginPath(); ctx.arc(-f.facing * 30, -84, 16, 0, Math.PI * 2); ctx.fill();
    } else if (f.state === 'attack' && f.move === 'special') {
      ctx.beginPath(); ctx.arc(f.facing * 46, -100, 20, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(f.facing * 40, -66, 20, 0, Math.PI * 2); ctx.fill();
    } else if (f.state === 'block') {
      ctx.beginPath(); ctx.arc(f.facing * 22, -108, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(f.facing * 22, -76, 18, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(f.facing * 34, -78, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-f.facing * 34, -78, 18, 0, Math.PI * 2); ctx.fill();
    }
    // Kick: one leg extended.
    if (f.state === 'attack' && f.move === 'kick') {
      ctx.fillStyle = dark;
      ctx.fillRect(f.facing * 10, -40, f.facing * 66, 14);
    }
  }
  // Win pose: arm raised.
  if (f.state === 'win') {
    ctx.fillStyle = light;
    ctx.fillRect(f.facing * 6, -168, 12, 56);
  }
  ctx.restore();

  // Name tag under the fighter, small and plain.
  ctx.save();
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(23,16,31,0.75)';
  const label = f.def.name;
  const lw = ctx.measureText(label).width + 16;
  rr(ctx, f.x - lw / 2, f.y + 12, lw, 24, 6); ctx.fill();
  ctx.fillStyle = def.color;
  ctx.fillText(label, f.x, f.y + 29);
  ctx.restore();
}

function drawProjectiles(ctx, m) {
  for (const pr of m.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.fillStyle = pr.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(-5, -5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, m) {
  for (const pt of m.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    ctx.restore();
  }
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(23,16,31,0.85)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = '#3a2430';
  rr(ctx, x, y, w, h, 4); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = frac > 0.3 ? color : '#ff5340';
    const fw = Math.max(0, w * frac);
    if (flip) rr(ctx, x + w - fw, y, fw, h, 4);
    else rr(ctx, x, y, fw, h, 4);
    ctx.fill();
  }
}

function drawHud(ctx, m, t) {
  const p1 = m.p1, p2 = m.p2;
  // Names.
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f7ead2';
  ctx.fillText(p1.def.name, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 44);
  // Health bars.
  healthBar(ctx, 40, 56, 480, 22, p1.health / MATCH.startHealth, p1.def.color, true);
  healthBar(ctx, 760, 56, 480, 22, p2.health / MATCH.startHealth, p2.def.color, false);
  // Round pips.
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#e8a33d' : 'rgba(247,234,210,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 96, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#e8a33d' : 'rgba(247,234,210,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 96, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  const secs = Math.max(0, Math.ceil(m.timer / 60));
  ctx.fillStyle = 'rgba(23,16,31,0.85)';
  rr(ctx, 596, 30, 88, 62, 10); ctx.fill();
  ctx.fillStyle = secs <= 10 ? '#ff5340' : '#f7ead2';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), 640, 76);
  // Meter bars, bottom corners. Gold fills when the special is ready.
  const meterLabel = (f, x, align) => {
    ctx.textAlign = align;
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = f.meter >= MATCH.specialCost ? '#e8a33d' : '#f7ead2';
    ctx.fillText(f.meter >= MATCH.specialCost ? 'JURUS SIAP' : 'JURUS', x, 664);
  };
  meterLabel(p1, 40, 'left');
  meterLabel(p2, 1240, 'right');
  ctx.fillStyle = 'rgba(23,16,31,0.85)';
  rr(ctx, 37, 672, 306, 16, 6); ctx.fill();
  rr(ctx, 937, 672, 306, 16, 6); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  if (p1.meter > 0) { rr(ctx, 40, 675, 300 * (p1.meter / MATCH.meterMax), 10, 4); ctx.fill(); }
  if (p2.meter > 0) { const w2 = 300 * (p2.meter / MATCH.meterMax); rr(ctx, 1240 - w2, 675, w2, 10, 4); ctx.fill(); }
  void t;
}

function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(23,16,31,0.55)';
  ctx.fillRect(0, 250, W, 150);
  ctx.fillStyle = color || '#e8a33d';
  ctx.font = 'bold 96px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, 640, 340);
  if (sub) {
    ctx.fillStyle = '#f7ead2';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(sub, 640, 382);
  }
  ctx.restore();
}

function drawMenu(ctx, mouse, mode, t) {
  drawStage(ctx, t);
  // Two fighters posed on the stage, facing each other.
  const kira = { defId: 'kira', def: { ...{ id: 'kira', name: 'KIRA', title: 'Si Bilah Bara', color: '#ff7a2f', dark: '#c24e12', light: '#ffb37a', height: 168, width: 52 } }, x: 250, y: ARENA.floorY, facing: 1, state: 'idle', stateFrame: 0, move: null, moveFrame: 0, walkCycle: 0 };
  const bram = { defId: 'bram', def: { ...{ id: 'bram', name: 'BRAM', title: 'Si Tinju Batu', color: '#2fd4c0', dark: '#14857a', light: '#8ff0e2', height: 150, width: 78 } }, x: 1030, y: ARENA.floorY, facing: -1, state: 'idle', stateFrame: 0, move: null, moveFrame: 0, walkCycle: 0 };
  drawFighter(ctx, kira, t);
  drawFighter(ctx, bram, t);
  // Title block.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(23,16,31,0.72)';
  rr(ctx, 340, 60, 600, 150, 14); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 74px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBER CLASH', 640, 132);
  ctx.fillStyle = '#f7ead2';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Duel di Pasar Malam', 640, 172);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(247,234,210,0.85)';
  ctx.fillText('Dua petarung, satu layar, tiga ronde.', 640, 196);
  ctx.restore();
  // Mode buttons.
  const buttons = [
    { id: 'versus', label: '2 PEMAIN', sub: 'Satu keyboard, berdua', x: 340, y: 300, w: 280, h: 76 },
    { id: 'cpu', label: 'LAWAN CPU', sub: 'Latihan lawan Bram', x: 660, y: 300, w: 280, h: 76 },
  ];
  for (const b of buttons) {
    const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    const active = mode === b.id;
    ctx.fillStyle = hover || active ? '#e8a33d' : '#f7ead2';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.fillStyle = '#17101f';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 36);
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(b.sub, b.x + b.w / 2, b.y + 60);
  }
  // Controls on a dark panel so the text never fights the sun or the stage.
  ctx.save();
  ctx.fillStyle = 'rgba(23,16,31,0.72)';
  rr(ctx, 300, 414, 680, 96, 12); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7ead2';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Kira: A/D gerak, W lompat, S blok, F jab, G tendang, H jurus', 640, 440);
  ctx.fillText('Bram: panah gerak, panah atas lompat, panah bawah blok, Koma jab, Titik tendang, / jurus', 640, 466);
  ctx.fillStyle = 'rgba(247,234,210,0.6)';
  ctx.fillText('Klik tombol di atas atau tekan 1 untuk 2 pemain, 2 untuk lawan CPU.', 640, 500);
  ctx.restore();
}

export function menuButtons() {
  return [
    { id: 'versus', x: 340, y: 300, w: 280, h: 76 },
    { id: 'cpu', x: 660, y: 300, w: 280, h: 76 },
  ];
}

export function draw(ctx, screen, m, mouse, t) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (m.shake > 0.5) {
    ctx.translate((m.rng() - 0.5) * m.shake, (m.rng() - 0.5) * m.shake);
  }
  if (screen === 'menu') {
    drawMenu(ctx, mouse, null, t);
    ctx.restore();
    return;
  }
  drawStage(ctx, t);
  drawReachWedge(ctx, m.p1);
  drawReachWedge(ctx, m.p2);
  drawFighter(ctx, m.p1, t);
  drawFighter(ctx, m.p2, t);
  drawProjectiles(ctx, m);
  drawParticles(ctx, m);
  drawHud(ctx, m, t);
  if (m.phase === 'intro') {
    drawBanner(ctx, m.banner, 'Siap...', '#f7ead2');
  } else if (m.phase === 'roundEnd' && !m.matchWinner) {
    drawBanner(ctx, m.banner, m.winner ? `${m.winner.def.name} mengambil ronde ini` : 'Tidak ada yang jatuh', '#e8a33d');
  } else if (m.phase === 'matchEnd' && m.matchWinner) {
    ctx.fillStyle = 'rgba(23,16,31,0.6)';
    ctx.fillRect(0, 0, W, H);
    drawBanner(ctx, `${m.matchWinner.def.name} MENANG`, `${m.matchWinner.def.title} juara pasar malam. Tekan R untuk tanding ulang.`, m.matchWinner.def.color);
  }
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(23,16,31,0.65)';
    ctx.fillRect(0, 0, W, H);
    drawBanner(ctx, 'JEDA', 'Tekan P untuk lanjut.', '#f7ead2');
  }
  ctx.restore();
}
