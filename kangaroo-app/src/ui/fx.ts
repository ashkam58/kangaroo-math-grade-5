// Rewards and feedback: confetti, toasts, and the reduced-motion switch.

import confetti from 'canvas-confetti';
import { get } from '../core/store';
import { h } from './h';

export function reducedMotion(): boolean {
  const m = get().settings.motion;
  if (m === 'reduce') return true;
  if (m === 'full') return false;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyMotionClass(): void {
  document.documentElement.classList.toggle('reduce-motion', reducedMotion());
}

const PARTY = ['#FF5A5F', '#FFC93C', '#2EBD6B', '#2BA8F5', '#8E6CF0', '#FF6FA8'];

/** Confetti for milestones. With reduced motion it is a single gentle burst. */
export function celebrate(big = false): void {
  if (reducedMotion()) {
    confetti({ particleCount: 30, spread: 50, startVelocity: 20, gravity: 1.5, ticks: 60, colors: PARTY, disableForReducedMotion: false });
    return;
  }
  confetti({ particleCount: big ? 160 : 70, spread: big ? 100 : 70, origin: { y: 0.7 }, colors: PARTY });
  if (big) {
    setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0, y: 0.8 }, colors: PARTY }), 200);
    setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1, y: 0.8 }, colors: PARTY }), 350);
  }
}

let toastHost: HTMLElement | null = null;

/** A friendly message that appears at the bottom for a few seconds. */
export function toast(text: string, kind: 'good' | 'info' | 'tip' = 'info', ms = 3200): void {
  if (!toastHost) {
    toastHost = h('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(toastHost);
  }
  const t = h('div', { class: `toast toast--${kind}` }, text);
  // Never more than three at once: the oldest goes first.
  while (toastHost.childElementCount >= 3 && toastHost.firstChild) toastHost.removeChild(toastHost.firstChild);
  toastHost.appendChild(t);
  setTimeout(() => t.classList.add('toast--out'), ms);
  setTimeout(() => t.remove(), ms + 400);
}
