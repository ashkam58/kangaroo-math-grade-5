// Tiny sound effects made with WebAudio: no sound files, nothing to download.
// Everything respects the mute toggle.

import { get } from './store';

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (get().settings.muted) return null;
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sfx = {
  tap() { tone(660, 0, 0.06, 'triangle', 0.08); },
  correct() { tone(523, 0, 0.12, 'triangle'); tone(659, 0.08, 0.12, 'triangle'); tone(784, 0.16, 0.2, 'triangle'); },
  /** A soft, friendly "hmm" — never a harsh buzzer. */
  wrong() { tone(330, 0, 0.18, 'sine', 0.12, 262); },
  star() { tone(1047, 0, 0.08, 'square', 0.05); tone(1319, 0.07, 0.12, 'square', 0.05); },
  hop() { tone(300, 0, 0.15, 'sine', 0.12, 600); },
  tick() { tone(1200, 0, 0.03, 'square', 0.03); },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.15));
    tone(1047, 0.5, 0.5, 'triangle', 0.12);
  },
  levelUp() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.18, 'square', 0.06)); },
};
