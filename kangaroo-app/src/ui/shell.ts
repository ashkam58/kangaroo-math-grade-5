// The frame around every screen: scoreboard header, main area, bottom dock,
// and a tiny hash router.

import { get, subscribe, today, update } from '../core/store';
import { rankFor } from '../core/scoring';
import { streak } from '../core/progress';
import { sfx } from '../core/audio';
import { h, clear } from './h';
import { icon } from './icons';
import { roo } from './mascot';

export type Page = (root: HTMLElement, params: string[]) => void | (() => void);

const routes: { pattern: RegExp; page: Page }[] = [];
let cleanup: (() => void) | void;
let mainEl: HTMLElement;
let dockEl: HTMLElement;

export function route(pattern: RegExp, page: Page) {
  routes.push({ pattern, page });
}

export function go(hash: string) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function currentPath(): string {
  return (location.hash || '#/').slice(1).split('?')[0] || '/';
}

function render() {
  const path = currentPath();
  if (typeof cleanup === 'function') cleanup();
  cleanup = undefined;
  clear(mainEl);
  for (const r of routes) {
    const m = path.match(r.pattern);
    if (m) {
      cleanup = r.page(mainEl, m.slice(1));
      break;
    }
  }
  updateDock(path);
  window.scrollTo(0, 0);
  // Move focus to the new screen's heading for keyboard and screen-reader users.
  const h1 = mainEl.querySelector('h1');
  if (h1) { h1.setAttribute('tabindex', '-1'); (h1 as HTMLElement).focus({ preventScroll: true }); }
}

const DOCK = [
  { href: '#/', label: 'Home', icon: 'home' as const, match: /^\/$/ },
  { href: '#/today', label: 'Today', icon: 'today' as const, match: /^\/(today|sprint|lesson)/ },
  { href: '#/labs', label: 'Labs', icon: 'labs' as const, match: /^\/lab/ },
  { href: '#/library', label: 'Library', icon: 'library' as const, match: /^\/(library|vault|tables|priority|papers)/ },
  { href: '#/calendar', label: 'Plan', icon: 'calendar' as const, match: /^\/calendar/ },
  { href: '#/progress', label: 'Progress', icon: 'progress' as const, match: /^\/(progress|parent|errors)/ },
];

function updateDock(path: string) {
  dockEl.querySelectorAll('a').forEach((a, i) => {
    if (DOCK[i].match.test(path)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function scoreboard(): HTMLElement {
  const starsN = h('span', { class: 'score__num' });
  const xpN = h('span', { class: 'score__num' });
  const streakN = h('span', { class: 'score__num' });
  const rankN = h('span', { class: 'score__num' });
  const rankBar = h('i');
  const muteBtn = h('button', { class: 'icon-btn', type: 'button' });
  const settingsBtn = h('a', { class: 'icon-btn', href: '#/settings', 'aria-label': 'Settings' }, icon('settings'));

  const paint = () => {
    const s = get();
    const r = rankFor(s.xp);
    starsN.textContent = String(s.stars);
    xpN.textContent = s.xp.toLocaleString('en-CA');
    streakN.textContent = String(streak(s, today()));
    rankN.textContent = r.rank.name;
    rankBar.style.width = `${Math.round(r.pct * 100)}%`;
    clear(muteBtn);
    muteBtn.appendChild(icon(s.settings.muted ? 'soundOff' : 'soundOn'));
    muteBtn.setAttribute('aria-label', s.settings.muted ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off');
    muteBtn.setAttribute('aria-pressed', String(s.settings.muted));
  };
  muteBtn.addEventListener('click', () => {
    update((s) => { s.settings.muted = !s.settings.muted; });
    sfx.tap();
  });
  subscribe(paint);
  paint();

  const box = (ic: SVGSVGElement, label: string, num: HTMLElement, extra?: HTMLElement, cls = '') =>
    h('div', { class: `score ${cls}`, title: label }, ic, h('div', null, h('span', { class: 'score__label' }, label), num, extra ?? null));

  return h('header', { class: 'scoreboard' },
    h('div', { class: 'scoreboard__inner' },
      h('a', { class: 'brand', href: '#/', 'aria-label': 'Kangaroo Coach home' },
        roo(undefined, 'idle'),
        h('div', null, h('b', null, 'Kangaroo Coach'), h('small', null, 'Road to Kangaroo Day'))),
      box(icon('star'), 'Stars', starsN),
      box(icon('bolt'), 'XP', xpN),
      box(icon('flame'), 'Day streak', streakN),
      box(icon('trophy'), 'Rank', rankN, h('div', { class: 'rankbar', 'aria-hidden': 'true' }, rankBar), 'score--rank'),
      muteBtn,
      settingsBtn,
    ));
}

function dock(): HTMLElement {
  return h('nav', { class: 'dock', 'aria-label': 'Main' },
    DOCK.map((d) => h('a', { href: d.href }, icon(d.icon), h('span', null, d.label))));
}

export function mountShell(root: HTMLElement) {
  mainEl = h('main', { class: 'main', id: 'main' });
  dockEl = dock();
  root.append(
    h('a', { class: 'skip-link', href: '#main', onclick: (e: Event) => { e.preventDefault(); mainEl.querySelector('h1')?.focus(); } }, 'Skip to content'),
    h('div', { class: 'app' }, scoreboard(), mainEl, dockEl),
  );
  window.addEventListener('hashchange', render);
  render();
}

export function rerender() { render(); }
