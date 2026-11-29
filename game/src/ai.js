// ai.js: the CPU opponent. Reads the gap and its own meter like a player
// learning a match-up: closes distance, pokes at jab range, kicks when the
// foe whiffs, fires the special only when the meter is full and the foe is
// far. Used for 1P mode and for the menu attract match.
import { MOVES } from './config.js';

export function makeAi(seed) {
  let s = seed >>> 0;
  const rng = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    cooldown: 0,
    held: { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false },
    decide(me, foe) {
      const out = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
      if (this.cooldown > 0) { this.cooldown--; return out; }
      const gap = Math.abs(foe.x - me.x);
      const dirToFoe = foe.x > me.x ? 1 : -1;
      const toward = dirToFoe > 0 ? 'right' : 'left';
      const away = dirToFoe > 0 ? 'left' : 'right';
      // The foe is mid-attack and close: block sometimes, step back sometimes.
      if (foe.state === 'attack' && gap < 160 && rng() < 0.5) {
        out.block = true;
        this.cooldown = 20;
        return out;
      }
      if (gap > 420) {
        out[toward] = true;
        if (me.meter >= 50 && rng() < 0.25) { out.special = true; this.cooldown = 45; }
        return out;
      }
      if (gap > MOVES.kick.range + 30) {
        out[toward] = true;
        if (rng() < 0.04) { out.jump = true; this.cooldown = 30; }
        return out;
      }
      // In range: poke, kick, or back off to reset.
      const roll = rng();
      if (roll < 0.45) { out.jab = true; this.cooldown = 22; }
      else if (roll < 0.7) { out.kick = true; this.cooldown = 38; }
      else if (roll < 0.8) { out[away] = true; this.cooldown = 18; }
      else if (roll < 0.88 && me.meter >= 50) { out.special = true; this.cooldown = 50; }
      else { out.block = true; this.cooldown = 15; }
      return out;
    },
  };
}
