// Chunky hand-drawn style icons, all inline SVG.

import { svg } from './h';

const INK = '#1F1646';
const wrap = (body: string, vb = '0 0 48 48') =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

export const ICONS = {
  star: wrap(`<path d="M24 5 L29.5 17.5 L43 18.8 L32.8 27.8 L35.8 41 L24 34 L12.2 41 L15.2 27.8 L5 18.8 L18.5 17.5 Z" fill="#FFC93C"/>`),
  bolt: wrap(`<path d="M27 4 L10 27 H22 L19 44 L38 19 H25 Z" fill="#7FE0FF"/>`),
  flame: wrap(`<path d="M24 44 C13 44 8 36 9 28 C10 20 17 16 17 8 C24 12 27 18 26 24 C29 22 31 19 31 15 C37 20 40 27 39 32 C38 40 32 44 24 44 Z" fill="#FF8A3D"/><path d="M24 44 C19 44 16 40 17 36 C18 32 22 30 22 26 C27 29 30 33 29 37 C28 41 27 44 24 44 Z" fill="#FFC93C"/>`),
  soundOn: wrap(`<path d="M8 19 H16 L26 10 V38 L16 29 H8 Z" fill="#fff"/><path d="M32 17 Q37 24 32 31 M36 12 Q45 24 36 36" fill="none"/>`),
  soundOff: wrap(`<path d="M8 19 H16 L26 10 V38 L16 29 H8 Z" fill="#fff"/><path d="M32 18 L42 30 M42 18 L32 30" fill="none"/>`),
  home: wrap(`<path d="M6 23 L24 7 L42 23" fill="none"/><path d="M11 20 V41 H37 V20" fill="#FFC93C"/><rect x="20" y="28" width="9" height="13" fill="#fff"/>`),
  today: wrap(`<rect x="7" y="10" width="34" height="31" rx="6" fill="#fff"/><path d="M7 19 H41" /><path d="M15 5 V13 M33 5 V13"/><path d="M16 29 L22 35 L33 24" fill="none" stroke="#2EBD6B" stroke-width="5"/>`),
  labs: wrap(`<path d="M18 5 H30 M20 5 V18 L8 38 Q6 43 12 43 H36 Q42 43 40 38 L28 18 V5" fill="#BFF3F8"/><path d="M12 32 H36 L40 38 Q42 43 36 43 H12 Q6 43 8 38 Z" fill="#E35FD3"/><circle cx="21" cy="26" r="2.5" fill="${INK}"/>`),
  library: wrap(`<rect x="7" y="8" width="10" height="34" rx="2" fill="#FF5A5F"/><rect x="19" y="8" width="10" height="34" rx="2" fill="#2BA8F5"/><path d="M31 10 L39 8 L45 40 L37 42 Z" fill="#FFC93C"/>`),
  progress: wrap(`<path d="M6 42 H42" /><rect x="9" y="26" width="7" height="16" fill="#2EBD6B"/><rect x="20.5" y="17" width="7" height="25" fill="#FFC93C"/><rect x="32" y="8" width="7" height="34" fill="#FF5A5F"/>`),
  calendar: wrap(`<rect x="6" y="9" width="36" height="33" rx="6" fill="#fff"/><path d="M6 18 H42" /><path d="M15 5 V12 M33 5 V12"/><rect x="12" y="23" width="6" height="5" fill="#FF5A5F" stroke-width="2"/><rect x="21" y="23" width="6" height="5" fill="#FFC93C" stroke-width="2"/><rect x="30" y="23" width="6" height="5" fill="#2BA8F5" stroke-width="2"/><rect x="12" y="32" width="6" height="5" fill="#2EBD6B" stroke-width="2"/>`),
  settings: wrap(`<path d="M24 4 L28 9 L34 7 L35 13 L41 15 L39 21 L44 24 L39 27 L41 33 L35 35 L34 41 L28 39 L24 44 L20 39 L14 41 L13 35 L7 33 L9 27 L4 24 L9 21 L7 15 L13 13 L14 7 L20 9 Z" fill="#C9874A"/><circle cx="24" cy="24" r="7" fill="#fff"/>`),
  check: wrap(`<path d="M10 25 L20 35 L39 14" fill="none" stroke="#fff" stroke-width="6"/>`),
  moon: wrap(`<path d="M30 6 A18 18 0 1 0 42 32 A14 14 0 0 1 30 6 Z" fill="#B9A8FF"/>`),
  snow: wrap(`<path d="M24 5 V43 M7.5 14.5 L40.5 33.5 M7.5 33.5 L40.5 14.5 M19 8 L24 13 L29 8 M19 40 L24 35 L29 40" fill="none" stroke="#2BA8F5"/>`),
  trophy: wrap(`<path d="M13 6 H35 V18 Q35 30 24 31 Q13 30 13 18 Z" fill="#FFC93C"/><path d="M13 11 Q4 11 7 20 Q9 25 14 24 M35 11 Q44 11 41 20 Q39 25 34 24" fill="none"/><rect x="20" y="31" width="8" height="6" fill="#FFC93C"/><rect x="13" y="37" width="22" height="6" rx="2" fill="#C9874A"/>`),
  play: wrap(`<path d="M15 8 L39 24 L15 40 Z" fill="#fff"/>`),
  lock: wrap(`<rect x="10" y="21" width="28" height="21" rx="5" fill="#E8E3FA"/><path d="M16 21 V15 A8 8 0 0 1 32 15 V21" fill="none"/>`),
  info: wrap(`<circle cx="24" cy="24" r="19" fill="#BFE6FF"/><path d="M24 22 V34" stroke-width="5"/><circle cx="24" cy="14" r="2.5" fill="${INK}"/>`),
  heart: wrap(`<path d="M24 41 C10 31 5 24 6 16 C7 9 15 6 20 10 L24 14 L28 10 C33 6 41 9 42 16 C43 24 38 31 24 41 Z" fill="#FF6FA8"/>`),
  parent: wrap(`<circle cx="17" cy="13" r="6" fill="#FFD7B0"/><circle cx="33" cy="18" r="5" fill="#FFD7B0"/><path d="M7 42 Q7 24 17 24 Q27 24 27 42 Z" fill="#8E6CF0"/><path d="M25 42 Q25 28 33 28 Q41 28 41 42 Z" fill="#2EBD6B"/>`),
  errors: wrap(`<rect x="9" y="6" width="30" height="37" rx="5" fill="#fff"/><path d="M15 15 H33 M15 23 H33 M15 31 H26" /><circle cx="35" cy="35" r="8" fill="#FF8A3D"/><path d="M35 31 V36 M35 39 V39.5" stroke-width="3"/>`),
  vault: wrap(`<rect x="6" y="8" width="36" height="34" rx="6" fill="#FFC93C"/><circle cx="24" cy="25" r="9" fill="#fff"/><path d="M24 16 V20 M24 30 V34 M15 25 H19 M29 25 H33"/>`),
  table: wrap(`<rect x="6" y="6" width="36" height="36" rx="5" fill="#fff"/><path d="M6 18 H42 M6 30 H42 M18 6 V42 M30 6 V42"/><rect x="19.5" y="19.5" width="9" height="9" fill="#FF5A5F" stroke="none"/>`),
  paper: wrap(`<path d="M11 5 H30 L38 13 V43 H11 Z" fill="#fff"/><path d="M30 5 V13 H38"/><path d="M17 22 H31 M17 29 H31 M17 36 H25"/>`),
  priority: wrap(`<path d="M8 42 V8 H34 L28 16 L34 24 H8" fill="#FF5A5F"/>`),
  back: wrap(`<path d="M28 10 L14 24 L28 38" fill="none" stroke-width="6"/>`),
  next: wrap(`<path d="M20 10 L34 24 L20 38" fill="none" stroke-width="6"/>`),
  download: wrap(`<path d="M24 6 V30 M14 21 L24 31 L34 21" fill="none" stroke-width="5"/><path d="M8 34 V41 H40 V34" fill="none" stroke-width="5"/>`),
  upload: wrap(`<path d="M24 32 V8 M14 17 L24 7 L34 17" fill="none" stroke-width="5"/><path d="M8 34 V41 H40 V34" fill="none" stroke-width="5"/>`),
  practice: wrap(`<circle cx="24" cy="24" r="19" fill="#FF5A5F"/><circle cx="24" cy="24" r="12" fill="#fff"/><circle cx="24" cy="24" r="5" fill="#FF5A5F"/>`),
  brain: wrap(`<path d="M24 9 C20 5 12 6 11 13 C5 14 4 22 8 25 C5 30 9 37 15 36 C17 42 24 42 24 38 Z" fill="#FF6FA8"/><path d="M24 9 C28 5 36 6 37 13 C43 14 44 22 40 25 C43 30 39 37 33 36 C31 42 24 42 24 38 Z" fill="#FF8FB8"/>`),
  cards: wrap(`<rect x="6" y="12" width="24" height="30" rx="4" fill="#fff" transform="rotate(-10 18 27)"/><rect x="18" y="8" width="24" height="30" rx="4" fill="#FFC93C"/><path d="M25 20 H35 M25 26 H32"/>`),
  flag: wrap(`<path d="M12 6 V43" fill="none"/><path d="M12 8 H38 L32 17 L38 26 H12 Z" fill="#FF5A5F"/>`),
  mock: wrap(`<rect x="8" y="5" width="32" height="38" rx="5" fill="#fff"/><circle cx="16" cy="15" r="3" fill="${INK}"/><circle cx="16" cy="24" r="3"/><circle cx="16" cy="33" r="3" fill="${INK}"/><path d="M23 15 H33 M23 24 H33 M23 33 H33"/>`),
};

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, cls = ''): SVGSVGElement {
  const el = svg(ICONS[name]);
  if (cls) el.setAttribute('class', cls);
  return el;
}
