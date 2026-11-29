// moves.js: resolving one attack against the other fighter.
// A hit needs the defender inside the attacker's reach wedge and on the
// ground line. A block (held, facing the attacker, grounded) turns damage
// into chip and no knockback. A special also spawns a travelling projectile.
import { MOVES } from './config.js';
import { attackIsActive, attackReach, fighterHitbox } from './fighter.js';

export function resolveAttack(att, def, fx) {
  if (!attackIsActive(att) || att.hasHit) return;
  if (att.move === 'special') return; // specials hit through their projectile
  const reach = attackReach(att);
  if (!reach) return;
  const box = fighterHitbox(def);
  const lo = Math.min(reach.from, reach.to);
  const hi = Math.max(reach.from, reach.to);
  const overlaps = hi >= box.left && lo <= box.right;
  const heightOk = Math.abs(def.y - att.y) < 120;
  if (!overlaps || !heightOk) return;
  att.hasHit = true;
  applyHit(att, def, att.move, fx);
}

export function applyHit(att, def, moveKey, fx) {
  const m = MOVES[moveKey];
  const dmg = Math.round(m.damage * (att.def.damageMul || 1));
  // Block reads: the defender holds block, is grounded, and faces the attacker.
  const facingAttacker = Math.sign(att.x - def.x) === def.facing;
  const isBlocked = def.blocking && def.grounded && facingAttacker && def.state !== 'hit' && def.state !== 'down';
  if (isBlocked) {
    def.health = Math.max(0, def.health - m.chip);
    def.meter = Math.min(100, def.meter + m.meterGain / 2);
    fx.onBlock(att, def, m);
  } else {
    def.health = Math.max(0, def.health - dmg);
    def.state = 'hit';
    def.stateFrame = 0;
    def.move = null;
    const dir = Math.sign(def.x - att.x) || 1;
    def.x += dir * m.knockback * 0.12;
    att.meter = Math.min(100, att.meter + m.meterGain);
    def.meter = Math.min(100, def.meter + m.meterGain / 2);
    fx.onHit(att, def, m);
  }
  if (def.health <= 0) fx.onKo(att, def);
}
