// Roo, the kangaroo mascot, drawn in plain SVG. Roo holds a different prop
// for each topic, so a topic is recognisable by picture as well as colour.

import type { Prop } from '../core/topics';
import { svg } from './h';

const INK = '#1F1646';
const FUR = '#E39B5B';
const FUR_DARK = '#C97A3D';
const LIGHT = '#F7D9B0';
const PINK = '#F6A7A0';

function gearPath(r: number, teeth: number, depth: number): string {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r + depth : r;
    pts.push(`${(Math.cos(a0) * rr).toFixed(1)} ${(Math.sin(a0) * rr).toFixed(1)}`);
    pts.push(`${(Math.cos(a1) * rr).toFixed(1)} ${(Math.sin(a1) * rr).toFixed(1)}`);
  }
  return 'M' + pts.join(' L') + ' Z';
}

const T = (x: number, y: number, s: string, size = 15, fill = INK) =>
  `<text x="${x}" y="${y}" font-family="Fredoka, sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" dominant-baseline="central" fill="${fill}" stroke="none">${s}</text>`;

/** Prop artwork, centred on (0, 0), roughly 44 units across. */
export const PROPS: Record<Prop, string> = {
  stopwatch: `<rect x="-5" y="-27" width="10" height="7" rx="2" fill="#FFC93C"/><circle r="18" fill="#fff"/><path d="M0 0 V-11 M0 0 L8 5" stroke-width="3.5"/><circle r="2.5" fill="${INK}"/>`,
  cube: `<path d="M0 -20 L18 -10 L0 0 L-18 -10 Z" fill="#FFB8B8"/><path d="M-18 -10 L0 0 L0 20 L-18 10 Z" fill="#FF5A5F"/><path d="M18 -10 L0 0 L0 20 L18 10 Z" fill="#C93A3F"/>`,
  binoculars: `<rect x="-19" y="-14" width="15" height="24" rx="6" fill="#FF8A3D"/><rect x="4" y="-14" width="15" height="24" rx="6" fill="#FF8A3D"/><rect x="-4" y="-8" width="8" height="9" fill="${INK}"/><circle cx="-11.5" cy="12" r="7" fill="#BEE9FF"/><circle cx="11.5" cy="12" r="7" fill="#BEE9FF"/>`,
  scissors: `<path d="M-3 3 L12 -22 M3 3 L-12 -22" stroke-width="5"/><circle cx="-9" cy="11" r="8" fill="#FFA62B"/><circle cx="9" cy="11" r="8" fill="#FFA62B"/>`,
  mirror: `<rect x="-4" y="8" width="8" height="18" rx="4" fill="#C9874A"/><ellipse cx="0" cy="-6" rx="15" ry="18" fill="#BFF3F8"/><path d="M-7 -15 L1 -20 M-8 -7 L5 -15" stroke="#fff" stroke-width="3"/>`,
  gear: `<path d="${gearPath(15, 8, 5)}" fill="#C9874A"/><circle r="6" fill="#FFF7E8"/>`,
  magnifier: `<path d="M7 6 L19 19" stroke-width="8"/><circle cx="-4" cy="-5" r="15" fill="#E6DDFF"/><path d="M-12 -9 Q-9 -15 -3 -16" stroke="#fff" stroke-width="3" fill="none"/>`,
  tiles: `<rect x="-22" y="-14" width="20" height="24" rx="5" fill="#fff"/>${T(-12, -2, '7')}<rect x="2" y="-8" width="20" height="24" rx="5" fill="#2BA8F5"/>${T(12, 4, '3', 15, '#fff')}`,
  wand: `<path d="M-15 18 L6 -3" stroke-width="5"/><path d="M9 -22 L12.5 -12.5 L22 -12 L14.5 -6 L17 4 L9 -1.5 L1 4 L3.5 -6 L-4 -12 L5.5 -12.5 Z" fill="#FFE066"/>`,
  backpack: `<rect x="-16" y="-16" width="32" height="34" rx="9" fill="#2EBD6B"/><rect x="-10" y="2" width="20" height="12" rx="4" fill="#8DE3AE"/><path d="M-8 -16 Q0 -28 8 -16" fill="none" stroke-width="4"/>`,
  ruler: `<g transform="rotate(-30)"><rect x="-24" y="-8" width="48" height="16" rx="3" fill="#FFE066"/><path d="M-16 -8 V-1 M-8 -8 V-3 M0 -8 V-1 M8 -8 V-3 M16 -8 V-1" stroke-width="2.5"/></g>`,
  beads: `<path d="M-22 -4 Q0 18 22 -4" fill="none" stroke-width="2.5"/><circle cx="-14" cy="4" r="7" fill="#FF5A5F"/><circle cx="0" cy="8" r="7" fill="#FFC93C"/><circle cx="14" cy="4" r="7" fill="#3F6FFF"/>`,
  abacus: `<rect x="-20" y="-18" width="40" height="36" rx="4" fill="#FFF7E8"/><path d="M-20 -6 H20 M-20 6 H20" stroke-width="2.5"/><circle cx="-10" cy="-6" r="4.5" fill="#FF5A5F"/><circle cx="-1" cy="-6" r="4.5" fill="#FF5A5F"/><circle cx="6" cy="6" r="4.5" fill="#5DD39E"/><circle cx="14" cy="6" r="4.5" fill="#5DD39E"/>`,
  pizza: `<path d="M-18 -16 Q0 -26 18 -16 L0 22 Z" fill="#FFD36B"/><path d="M-18 -16 Q0 -26 18 -16" fill="none" stroke="#C97A3D" stroke-width="6"/><circle cx="-4" cy="-6" r="4" fill="#E5484D" stroke-width="2"/><circle cx="5" cy="4" r="3.5" fill="#E5484D" stroke-width="2"/>`,
  clock: `<circle r="19" fill="#fff"/><path d="M0 0 V-12 M0 0 L9 3" stroke-width="3.5"/><circle r="2.5" fill="${INK}"/><path d="M0 -19 V-15 M19 0 H15 M0 19 V15 M-19 0 H-15" stroke-width="2.5"/>`,
  sieve: `<circle r="19" fill="#5B5BD6"/>${T(0, 1, '÷', 26, '#fff')}`,
  map: `<path d="M-20 -14 L-7 -18 L7 -14 L20 -18 L20 14 L7 18 L-7 14 L-20 18 Z" fill="#BFF5EE"/><path d="M-12 8 L-2 -6 L10 2" fill="none" stroke-width="2.5"/><circle cx="-12" cy="8" r="3.5" fill="${INK}"/><circle cx="-2" cy="-6" r="3.5" fill="${INK}"/><circle cx="10" cy="2" r="3.5" fill="${INK}"/>`,
  trophy: `<path d="M-14 -18 H14 V-6 Q14 8 0 10 Q-14 8 -14 -6 Z" fill="#FFD23F"/><path d="M-14 -12 Q-24 -12 -20 -2 Q-17 3 -12 2 M14 -12 Q24 -12 20 -2 Q17 3 12 2" fill="none" stroke-width="3"/><rect x="-4" y="10" width="8" height="7" fill="#FFD23F"/><rect x="-11" y="17" width="22" height="6" rx="2" fill="#C9874A"/>`,
  spinner: `<circle r="19" fill="#fff"/><path d="M0 0 L0 -19 A19 19 0 0 1 19 0 Z" fill="#D2337C"/><path d="M0 0 L0 19 A19 19 0 0 1 -19 0 Z" fill="#D2337C"/><path d="M0 0 L9 -10" stroke-width="4"/><circle r="3" fill="${INK}"/>`,
  flag: `<path d="M-14 24 V-22" stroke-width="4"/><path d="M-14 -22 H18 V2 H-14 Z" fill="#fff"/><path d="M-14 -22 H-6 V-14 H-14 Z M2 -22 H10 V-14 H2 Z M-6 -14 H2 V-6 H-6 Z M10 -14 H18 V-6 H10 Z M-14 -6 H-6 V2 H-14 Z M2 -6 H10 V2 H2 Z" fill="${INK}" stroke="none"/>`,
};

export type Pose = 'idle' | 'hop' | 'cheer' | 'think' | 'wave';

export function rooMarkup(prop?: Prop, pose: Pose = 'idle', label = ''): string {
  const propSvg = prop ? `<g class="roo-prop" transform="translate(150 150)">${PROPS[prop]}</g>` : '';
  const title = label ? `<title>${label}</title>` : '';
  return `<svg class="roo roo--${pose}" viewBox="0 0 200 244" ${label ? 'role="img"' : 'aria-hidden="true"'} focusable="false">${title}
<g class="roo-all" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path class="roo-tail" d="M124 200 C158 202 182 216 194 236 C176 236 148 228 118 216 Z" fill="${FUR}"/>
  <ellipse cx="76" cy="232" rx="28" ry="9" fill="${FUR_DARK}"/>
  <ellipse cx="124" cy="232" rx="28" ry="9" fill="${FUR_DARK}"/>
  <ellipse cx="70" cy="200" rx="22" ry="29" fill="${FUR}"/>
  <ellipse cx="130" cy="200" rx="22" ry="29" fill="${FUR}"/>
  <path d="M100 116 C134 116 146 152 144 182 C142 212 124 224 100 224 C76 224 58 212 56 182 C54 152 66 116 100 116 Z" fill="${FUR}"/>
  <path d="M100 140 C119 140 127 162 126 184 C125 205 113 215 100 215 C87 215 75 205 74 184 C73 162 81 140 100 140 Z" fill="${LIGHT}" stroke="none"/>
  <path d="M81 188 Q100 205 119 188" fill="none" stroke-width="3.5"/>
  <g class="roo-arm-l"><path d="M78 142 C64 152 60 168 70 172 C79 175 84 162 90 152" fill="${FUR}"/></g>
  <g class="roo-arm-r"><path d="M122 142 C136 152 140 168 130 172 C121 175 116 162 110 152" fill="${FUR}"/></g>
  <g class="roo-head">
    <g class="roo-ear-l"><ellipse cx="74" cy="46" rx="13" ry="30" transform="rotate(-18 74 46)" fill="${FUR}"/><ellipse cx="74.5" cy="49" rx="6" ry="20" transform="rotate(-18 74.5 49)" fill="${PINK}" stroke="none"/></g>
    <g class="roo-ear-r"><ellipse cx="126" cy="46" rx="13" ry="30" transform="rotate(18 126 46)" fill="${FUR}"/><ellipse cx="125.5" cy="49" rx="6" ry="20" transform="rotate(18 125.5 49)" fill="${PINK}" stroke="none"/></g>
    <path d="M100 58 C131 58 143 78 141 98 C139 118 123 127 100 127 C77 127 61 118 59 98 C57 78 69 58 100 58 Z" fill="${FUR}"/>
    <ellipse cx="100" cy="107" rx="23" ry="15" fill="${LIGHT}"/>
    <ellipse cx="100" cy="98" rx="7.5" ry="5.5" fill="${INK}"/>
    <path d="M92 110 Q100 117 108 110" fill="none" stroke-width="3"/>
    <g class="roo-eyes">
      <ellipse cx="85" cy="84" rx="5.5" ry="7" fill="${INK}" stroke="none"/>
      <ellipse cx="115" cy="84" rx="5.5" ry="7" fill="${INK}" stroke="none"/>
      <circle cx="87" cy="81" r="2" fill="#fff" stroke="none"/>
      <circle cx="117" cy="81" r="2" fill="#fff" stroke="none"/>
    </g>
    <circle cx="71" cy="103" r="6.5" fill="#FF8FA3" opacity=".6" stroke="none"/>
    <circle cx="129" cy="103" r="6.5" fill="#FF8FA3" opacity=".6" stroke="none"/>
  </g>
  ${propSvg}
</g></svg>`;
}

export function roo(prop?: Prop, pose: Pose = 'idle', label = ''): SVGSVGElement {
  return svg(rooMarkup(prop, pose, label));
}

/** Just the prop, as a small badge icon. */
export function propIcon(prop: Prop, size = 40): SVGSVGElement {
  return svg(`<svg class="prop-icon" viewBox="-28 -28 56 56" width="${size}" height="${size}" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${PROPS[prop]}</g></svg>`);
}
