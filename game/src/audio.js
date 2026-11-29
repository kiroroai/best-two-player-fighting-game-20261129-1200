// audio.js: all sound is synthesized with WebAudio, no audio files.
// Short blips only: a hit thock, a whoosh, a KO boom, a round bell.
export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish; a blocked AudioContext must never break the fight.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    jab() { tone(180, 0.08, 'square', 0.12, 90); },
    kick() { tone(120, 0.12, 'square', 0.16, 60); },
    block() { tone(320, 0.05, 'triangle', 0.08, 240); },
    special() { tone(520, 0.28, 'sawtooth', 0.12, 140); },
    ko() { tone(90, 0.5, 'sawtooth', 0.22, 30); tone(55, 0.6, 'sine', 0.25, 28); },
    bell() { tone(880, 0.35, 'sine', 0.14); tone(1320, 0.3, 'sine', 0.07); },
    select() { tone(660, 0.07, 'triangle', 0.1, 880); },
  };
}
