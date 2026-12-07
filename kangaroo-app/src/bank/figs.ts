// Small SVG drawing kit for question figures and picture options.
// Every builder returns SVG markup (a string), so questions stay plain data.
// The labs reuse these too.

const INK = '#1F1646';

export const FILL: Record<string, string> = {
  '.': '#FFFFFF', w: '#FFFFFF', '#': '#3B2F72', k: INK,
  r: '#FF8A8E', b: '#7CC4FA', y: '#FFD966', g: '#7ADBA0', o: '#FFB070', p: '#B9A2F7', x: '#C9C3DE', s: '#9EE6EE',
};

const f = (n: number) => Math.round(n * 10) / 10;

function wrap(w: number, h: number, body: string, label: string, maxW?: number): string {
  const style = maxW ? ` style="max-width:${maxW}px"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" role="img" aria-label="${label.replace(/"/g, '&quot;')}"${style}>${body}</svg>`;
}

// ---------- symbols drawn as shapes (fonts never miss a glyph) ----------

export type Sym = 'star' | 'dot' | 'tri' | 'sq' | 'heart' | 'moon' | 'plus' | 'ring' | 'diamond' | 'smile';

export const SYM_NAMES: Record<Sym, string> = {
  star: 'star', dot: 'dot', tri: 'triangle', sq: 'square', heart: 'heart', moon: 'moon', plus: 'plus', ring: 'ring', diamond: 'diamond', smile: 'smiley',
};

export function symbol(sym: string, cx: number, cy: number, s: number, fill = INK): string {
  const r = s / 2;
  switch (sym) {
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.45 : r;
        pts.push(`${f(cx + rr * Math.cos(a))},${f(cy + rr * Math.sin(a))}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
    }
    case 'dot': return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.7)}" fill="${fill}"/>`;
    case 'ring': return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.65)}" fill="none" stroke="${fill}" stroke-width="${f(s * 0.14)}"/>`;
    case 'tri': return `<polygon points="${f(cx)},${f(cy - r)} ${f(cx + r * 0.95)},${f(cy + r * 0.75)} ${f(cx - r * 0.95)},${f(cy + r * 0.75)}" fill="${fill}"/>`;
    case 'sq': return `<rect x="${f(cx - r * 0.7)}" y="${f(cy - r * 0.7)}" width="${f(r * 1.4)}" height="${f(r * 1.4)}" fill="${fill}"/>`;
    case 'diamond': return `<polygon points="${f(cx)},${f(cy - r)} ${f(cx + r * 0.7)},${f(cy)} ${f(cx)},${f(cy + r)} ${f(cx - r * 0.7)},${f(cy)}" fill="${fill}"/>`;
    case 'plus': return `<path d="M${f(cx - r * 0.25)} ${f(cy - r * 0.85)}h${f(r * 0.5)}v${f(r * 0.6)}h${f(r * 0.6)}v${f(r * 0.5)}h${f(-r * 0.6)}v${f(r * 0.6)}h${f(-r * 0.5)}v${f(-r * 0.6)}h${f(-r * 0.6)}v${f(-r * 0.5)}h${f(r * 0.6)}z" fill="${fill}"/>`;
    case 'heart': return `<path d="M${f(cx)} ${f(cy + r * 0.85)} C ${f(cx - r * 1.3)} ${f(cy - r * 0.1)}, ${f(cx - r * 0.6)} ${f(cy - r * 1.05)}, ${f(cx)} ${f(cy - r * 0.35)} C ${f(cx + r * 0.6)} ${f(cy - r * 1.05)}, ${f(cx + r * 1.3)} ${f(cy - r * 0.1)}, ${f(cx)} ${f(cy + r * 0.85)} z" fill="${fill}"/>`;
    case 'moon': return `<path d="M${f(cx + r * 0.3)} ${f(cy - r * 0.85)} A ${f(r * 0.85)} ${f(r * 0.85)} 0 1 0 ${f(cx + r * 0.3)} ${f(cy + r * 0.85)} A ${f(r * 0.65)} ${f(r * 0.65)} 0 1 1 ${f(cx + r * 0.3)} ${f(cy - r * 0.85)} z" fill="${fill}"/>`;
    case 'smile': return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.8)}" fill="#FFD966" stroke="${fill}" stroke-width="${f(s * 0.06)}"/><circle cx="${f(cx - r * 0.28)}" cy="${f(cy - r * 0.2)}" r="${f(r * 0.1)}" fill="${fill}"/><circle cx="${f(cx + r * 0.28)}" cy="${f(cy - r * 0.2)}" r="${f(r * 0.1)}" fill="${fill}"/><path d="M${f(cx - r * 0.4)} ${f(cy + r * 0.15)} Q ${f(cx)} ${f(cy + r * 0.55)} ${f(cx + r * 0.4)} ${f(cy + r * 0.15)}" fill="none" stroke="${fill}" stroke-width="${f(s * 0.06)}" stroke-linecap="round"/>`;
    default:
      return `<text x="${f(cx)}" y="${f(cy)}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="${f(s * 0.9)}" fill="${fill}">${sym}</text>`;
  }
}

// ---------- coloured grids ----------

export interface GridOpts {
  cell?: number;
  /** Text or symbol per cell, row by row; '' or null for none. */
  marks?: (string | null)[][];
  label?: string;
  /** Draw thin lines for the empty (space) cells too. */
  ghost?: boolean;
  holes?: [number, number][];
  maxW?: number;
}

/**
 * rows: one string per row, one character per cell.
 * '.' white, '#' dark, r b y g o p x s colours, ' ' = no cell.
 */
export function grid(rows: string[], o: GridOpts = {}): string {
  const c = o.cell ?? 40;
  const R = rows.length;
  const C = Math.max(...rows.map((r) => r.length));
  const pad = 4;
  let body = '';
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      const ch = rows[i][j] ?? ' ';
      const x = pad + j * c, y = pad + i * c;
      if (ch === ' ') {
        if (o.ghost) body += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="none" stroke="#C9C3DE" stroke-width="1.5" stroke-dasharray="4 4"/>`;
        continue;
      }
      body += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${FILL[ch] ?? ch}" stroke="${INK}" stroke-width="2.5"/>`;
      const m = o.marks?.[i]?.[j];
      if (m) body += symbol(m, x + c / 2, y + c / 2, c * 0.62, ch === '#' || ch === 'k' ? '#fff' : INK);
    }
  }
  for (const [i, j] of o.holes ?? []) {
    body += `<circle cx="${pad + j * c + c / 2}" cy="${pad + i * c + c / 2}" r="${f(c * 0.22)}" fill="${INK}"/>`;
  }
  return wrap(C * c + pad * 2, R * c + pad * 2, body, o.label ?? 'grid picture', o.maxW);
}

/** A cube net: rows like [' x  ', 'xxxx', ' x  '] with one label per x in reading order. */
export function netFig(rows: string[], labels: string[], o: { cell?: number; label?: string; fill?: string } = {}): string {
  let k = 0;
  const marks = rows.map((r) => [...r].map((ch) => (ch === 'x' ? labels[k++] ?? '' : null)));
  const colourRows = rows.map((r) => r.replace(/x/g, o.fill ?? 'y'));
  return grid(colourRows, { cell: o.cell ?? 46, marks, label: o.label ?? 'a cube net' });
}

// ---------- isometric cube stacks ----------

/** heights[row][col], row 0 at the back. Draws unit cubes in isometric view. */
export function iso(heights: number[][], o: { s?: number; label?: string; colours?: string[][]; maxW?: number } = {}): string {
  const s = o.s ?? 30;
  const cx = Math.cos(Math.PI / 6) * s, cy = Math.sin(Math.PI / 6) * s;
  const R = heights.length, C = Math.max(...heights.map((r) => r.length));
  const H = Math.max(1, ...heights.flat());
  // 3D: x = col (to the right-down), y = row (to the left-down), z up.
  const P = (x: number, y: number, z: number) => [(x - y) * cx, (x + y) * cy - z * s] as const;
  const minX = P(0, R, 0)[0], maxX = P(C, 0, 0)[0];
  const minY = P(0, 0, H)[1], maxY = P(C, R, 0)[1];
  const pad = 6;
  const ox = -minX + pad, oy = -minY + pad;
  const pt = (x: number, y: number, z: number) => { const [a, b] = P(x, y, z); return `${f(a + ox)},${f(b + oy)}`; };
  let body = '';
  for (let y = 0; y < R; y++) {
    for (let x = 0; x < C; x++) {
      const hh = heights[y][x] ?? 0;
      for (let z = 0; z < hh; z++) {
        const base = o.colours?.[y]?.[x] ?? '#FFB070';
        const top = shadeHex(base, 0.35), right = base, left = shadeHex(base, -0.18);
        body += `<polygon points="${pt(x, y, z + 1)} ${pt(x + 1, y, z + 1)} ${pt(x + 1, y + 1, z + 1)} ${pt(x, y + 1, z + 1)}" fill="${top}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
        body += `<polygon points="${pt(x, y + 1, z)} ${pt(x + 1, y + 1, z)} ${pt(x + 1, y + 1, z + 1)} ${pt(x, y + 1, z + 1)}" fill="${left}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
        body += `<polygon points="${pt(x + 1, y, z)} ${pt(x + 1, y + 1, z)} ${pt(x + 1, y + 1, z + 1)} ${pt(x + 1, y, z + 1)}" fill="${right}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
      }
    }
  }
  return wrap(maxX - minX + pad * 2, maxY - minY + pad * 2, body, o.label ?? 'a stack of cubes', o.maxW);
}

/** One cube in isometric view with symbols on its top, left-front and right-front faces. */
export function cube3(top: string, left: string, right: string, o: { s?: number; label?: string } = {}): string {
  const s = o.s ?? 90;
  const cx = Math.cos(Math.PI / 6) * s, cy = Math.sin(Math.PI / 6) * s;
  const W = cx * 2 + 12, H = s * 2 + 12;
  const ox = 6, oy = 6;
  const A = [ox + cx, oy], B = [ox + 2 * cx, oy + cy], Cc = [ox + cx, oy + 2 * cy], D = [ox, oy + cy];
  const E = [ox, oy + cy + s], F = [ox + cx, oy + 2 * cy + s], G = [ox + 2 * cx, oy + cy + s];
  const poly = (ps: number[][], fill: string) => `<polygon points="${ps.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  // Symbols are drawn flat on each face with a matching skew so they look stuck on.
  const faceSym = (sym: string, m: string, ccx: number, ccy: number) =>
    `<g transform="translate(${f(ccx)},${f(ccy)}) ${m}">${symbol(sym, 0, 0, s * 0.55)}</g>`;
  let body = poly([A, B, Cc, D], '#FFF2B3') + poly([D, Cc, F, E], '#FFD966') + poly([Cc, B, G, F], '#FFC93C');
  body += faceSym(top, 'matrix(0.866,0.5,-0.866,0.5,0,0)', ox + cx, oy + cy);
  body += faceSym(left, 'matrix(0.866,0.5,0,1,0,0)', ox + cx / 2, oy + cy * 1.5 + s / 2);
  body += faceSym(right, 'matrix(0.866,-0.5,0,1,0,0)', ox + cx * 1.5, oy + cy * 1.5 + s / 2);
  return wrap(W, H, body, o.label ?? 'a cube', 140);
}

// ---------- gears ----------

export interface Gear { x: number; y: number; r: number; teeth: number; label?: string; fill?: string }

function gearPath(g: Gear): string {
  const n = g.teeth, ro = g.r, ri = g.r - Math.min(9, g.r * 0.22);
  const pts: string[] = [];
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2;
    const rr = i % 4 === 1 || i % 4 === 2 ? ro : ri;
    pts.push(`${f(g.x + rr * Math.cos(a))},${f(g.y + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${g.fill ?? '#E8C28F'}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${g.x}" cy="${g.y}" r="${f(Math.max(4, g.r * 0.16))}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
}

export function gearsFig(gs: Gear[], o: { w: number; h: number; arrowOn?: number; clockwise?: boolean; label?: string; extra?: string }): string {
  let body = gs.map(gearPath).join('');
  gs.forEach((g) => {
    if (g.label) body += `<text x="${g.x}" y="${g.y - Math.max(10, g.r * 0.3)}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="${f(Math.min(26, Math.max(16, g.r * 0.45)))}" fill="${INK}">${g.label}</text>`;
  });
  if (o.arrowOn != null) {
    const g = gs[o.arrowOn];
    body += turnArrow(g.x, g.y, g.r + 12, o.clockwise !== false);
  }
  body += o.extra ?? '';
  return wrap(o.w, o.h, body, o.label ?? 'gears');
}

export function turnArrow(x: number, y: number, r: number, clockwise: boolean): string {
  const a0 = -Math.PI * 0.85, a1 = -Math.PI * 0.25;
  const [s0, s1] = clockwise ? [a0, a1] : [a1, a0];
  const p0 = [x + r * Math.cos(s0), y + r * Math.sin(s0)], p1 = [x + r * Math.cos(s1), y + r * Math.sin(s1)];
  const tang = clockwise ? s1 + Math.PI / 2 : s1 - Math.PI / 2;
  const hx = p1[0] + 10 * Math.cos(tang), hy = p1[1] + 10 * Math.sin(tang);
  const back = tang + Math.PI;
  const w1 = [p1[0] + 12 * Math.cos(back + 0.5) , p1[1] + 12 * Math.sin(back + 0.5)];
  const w2 = [p1[0] + 12 * Math.cos(back - 0.5), p1[1] + 12 * Math.sin(back - 0.5)];
  return `<path d="M${f(p0[0])} ${f(p0[1])} A ${f(r)} ${f(r)} 0 0 ${clockwise ? 1 : 0} ${f(p1[0])} ${f(p1[1])}" fill="none" stroke="#D2337C" stroke-width="5" stroke-linecap="round"/>` +
    `<polygon points="${f(hx)},${f(hy)} ${f(w1[0])},${f(w1[1])} ${f(w2[0])},${f(w2[1])}" fill="#D2337C"/>`;
}

// ---------- clocks ----------

const SEG: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
};

/** A digital clock face. mirror: flipped left-right as seen in a mirror. */
export function digital(text: string, o: { mirror?: boolean; label?: string; w?: number } = {}): string {
  const dw = 34, dh = 60, gap = 12, colon = 14;
  let x = 16;
  let body = '';
  for (const ch of text) {
    if (ch === ':') {
      body += `<circle cx="${x + colon / 2}" cy="${16 + dh * 0.3}" r="4" fill="#FF5A5F"/><circle cx="${x + colon / 2}" cy="${16 + dh * 0.7}" r="4" fill="#FF5A5F"/>`;
      x += colon + gap / 2;
      continue;
    }
    const on = SEG[ch] ?? '';
    const t = 7, y0 = 16;
    const seg = (k: string, d: string) => `<path d="${d}" fill="${on.includes(k) ? '#FF5A5F' : '#3A2E6E'}"/>`;
    body += seg('a', `M${x + t} ${y0} h${dw - 2 * t} l-3 ${t} h${-(dw - 2 * t - 6)} z`);
    body += seg('d', `M${x + t} ${y0 + dh} h${dw - 2 * t} l-3 ${-t} h${-(dw - 2 * t - 6)} z`);
    body += seg('g', `M${x + t} ${y0 + dh / 2} l3 ${-t / 2} h${dw - 2 * t - 6} l3 ${t / 2} l-3 ${t / 2} h${-(dw - 2 * t - 6)} z`);
    body += seg('f', `M${x} ${y0 + t} v${dh / 2 - 2 * t + 2} l${t} -3 v${-(dh / 2 - 2 * t - 4)} z`);
    body += seg('b', `M${x + dw} ${y0 + t} v${dh / 2 - 2 * t + 2} l${-t} -3 v${-(dh / 2 - 2 * t - 4)} z`);
    body += seg('e', `M${x} ${y0 + dh / 2 + t - 2} v${dh / 2 - 2 * t + 2} l${t} -3 v${-(dh / 2 - 2 * t - 4)} z`);
    body += seg('c', `M${x + dw} ${y0 + dh / 2 + t - 2} v${dh / 2 - 2 * t + 2} l${-t} -3 v${-(dh / 2 - 2 * t - 4)} z`);
    x += dw + gap;
  }
  const W = x + 4;
  const inner = `<rect x="2" y="2" width="${W - 4}" height="${dh + 28}" rx="14" fill="#1B1250" stroke="${INK}" stroke-width="3"/>${body}`;
  const g = o.mirror ? `<g transform="translate(${W},0) scale(-1,1)">${inner}</g>` : inner;
  return wrap(W, dh + 32, g, o.label ?? `digital clock ${o.mirror ? 'in a mirror' : 'showing ' + text}`, o.w ?? 220);
}

/** An analogue clock face showing h:m. */
export function clockFace(hh: number, mm: number, o: { r?: number; label?: string } = {}): string {
  const r = o.r ?? 70, c = r + 6;
  let body = `<circle cx="${c}" cy="${c}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    body += `<text x="${f(c + (r - 16) * Math.cos(a))}" y="${f(c + (r - 16) * Math.sin(a))}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="${f(r * 0.2)}" fill="${INK}">${i}</text>`;
  }
  const am = (mm / 60) * Math.PI * 2 - Math.PI / 2;
  const ah = (((hh % 12) + mm / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  body += `<line x1="${c}" y1="${c}" x2="${f(c + r * 0.5 * Math.cos(ah))}" y2="${f(c + r * 0.5 * Math.sin(ah))}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
  body += `<line x1="${c}" y1="${c}" x2="${f(c + r * 0.78 * Math.cos(am))}" y2="${f(c + r * 0.78 * Math.sin(am))}" stroke="#FF5A5F" stroke-width="4.5" stroke-linecap="round"/>`;
  body += `<circle cx="${c}" cy="${c}" r="5" fill="${INK}"/>`;
  return wrap(c * 2, c * 2, body, o.label ?? `clock showing ${hh}:${String(mm).padStart(2, '0')}`, 180);
}

// ---------- bar models ----------

export interface BarRow { label: string; parts: { w: number; text?: string; fill?: string }[] }

export function bars(rows: BarRow[], o: { unit?: number; brace?: { row: number; from: number; to: number; text: string }; label?: string } = {}): string {
  const u = o.unit ?? 60, lab = 110, rh = 46, gap = 22;
  let body = '';
  let maxW = 0;
  rows.forEach((row, i) => {
    const y = 10 + i * (rh + gap);
    body += `<text x="${lab - 12}" y="${y + rh / 2}" text-anchor="end" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="22" fill="${INK}">${row.label}</text>`;
    let x = lab;
    for (const p of row.parts) {
      body += `<rect x="${x}" y="${y}" width="${p.w * u}" height="${rh}" rx="6" fill="${FILL[p.fill ?? 'y'] ?? p.fill}" stroke="${INK}" stroke-width="2.5"/>`;
      if (p.text) body += `<text x="${x + (p.w * u) / 2}" y="${y + rh / 2}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="20" fill="${INK}">${p.text}</text>`;
      x += p.w * u;
    }
    maxW = Math.max(maxW, x);
  });
  let H = 10 + rows.length * (rh + gap);
  if (o.brace) {
    const y = 10 + o.brace.row * (rh + gap) + rh + 6;
    const x0 = lab + o.brace.from * u, x1 = lab + o.brace.to * u;
    body += `<path d="M${x0} ${y} q0 10 10 10 H${(x0 + x1) / 2 - 8} l8 8 l8 -8 H${x1 - 10} q10 0 10 -10" fill="none" stroke="#D2337C" stroke-width="3"/>`;
    body += `<text x="${(x0 + x1) / 2}" y="${y + 36}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="20" fill="#D2337C">${o.brace.text}</text>`;
    H = Math.max(H, y + 46);
  }
  return wrap(maxW + 10, H, body, o.label ?? 'bar model', 560);
}

// ---------- dots and lines: graphs, magic shapes ----------

export interface Node { x: number; y: number; label?: string; fill?: string; r?: number }

export function network(nodes: Node[], edges: [number, number, string?][], o: { w: number; h: number; label?: string; r?: number; edgeW?: number } = { w: 300, h: 200 }): string {
  let body = '';
  for (const [a, b, lab] of edges) {
    const A = nodes[a], B = nodes[b];
    body += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${INK}" stroke-width="${o.edgeW ?? 3.5}" stroke-linecap="round"/>`;
    if (lab) {
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      body += `<rect x="${mx - 15}" y="${my - 13}" width="30" height="26" rx="8" fill="#FFF4D1" stroke="${INK}" stroke-width="2"/><text x="${mx}" y="${my + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="17" fill="${INK}">${lab}</text>`;
    }
  }
  for (const n of nodes) {
    const r = n.r ?? o.r ?? 20;
    body += `<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${FILL[n.fill ?? '.'] ?? n.fill}" stroke="${INK}" stroke-width="3"/>`;
    if (n.label) body += `<text x="${n.x}" y="${n.y + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="${f(r * 0.95)}" fill="${INK}">${n.label}</text>`;
  }
  return wrap(o.w, o.h, body, o.label ?? 'dots joined by lines');
}

// ---------- shapes on a square grid (area, perimeter) ----------

export function polyOnGrid(polys: { pts: [number, number][]; fill?: string; dash?: boolean }[], o: { w: number; h: number; cell?: number; label?: string; dots?: boolean; marks?: { x: number; y: number; text: string }[] }): string {
  const c = o.cell ?? 34, pad = 8;
  let body = '';
  for (let i = 0; i <= o.w; i++) body += `<line x1="${pad + i * c}" y1="${pad}" x2="${pad + i * c}" y2="${pad + o.h * c}" stroke="#D9D3EE" stroke-width="1.5"/>`;
  for (let j = 0; j <= o.h; j++) body += `<line x1="${pad}" y1="${pad + j * c}" x2="${pad + o.w * c}" y2="${pad + j * c}" stroke="#D9D3EE" stroke-width="1.5"/>`;
  for (const p of polys) {
    body += `<polygon points="${p.pts.map(([x, y]) => `${pad + x * c},${pad + y * c}`).join(' ')}" fill="${FILL[p.fill ?? 'b'] ?? p.fill}" fill-opacity="${p.dash ? 0 : 0.9}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"${p.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
  }
  for (const m of o.marks ?? []) body += `<text x="${pad + m.x * c}" y="${pad + m.y * c}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="20" fill="${INK}">${m.text}</text>`;
  return wrap(o.w * c + pad * 2, o.h * c + pad * 2, body, o.label ?? 'shape on squared paper', 520);
}

// ---------- folding paper and punching holes ----------

/** A square sheet n×n with holes punched in the given cells (row, col). */
export function sheet(n: number, holes: [number, number][], o: { cell?: number; label?: string; folds?: boolean } = {}): string {
  const c = o.cell ?? 26, pad = 4;
  let body = `<rect x="${pad}" y="${pad}" width="${n * c}" height="${n * c}" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  if (o.folds !== false) {
    body += `<line x1="${pad + (n * c) / 2}" y1="${pad}" x2="${pad + (n * c) / 2}" y2="${pad + n * c}" stroke="#B9A2F7" stroke-width="2" stroke-dasharray="5 5"/>`;
    body += `<line x1="${pad}" y1="${pad + (n * c) / 2}" x2="${pad + n * c}" y2="${pad + (n * c) / 2}" stroke="#B9A2F7" stroke-width="2" stroke-dasharray="5 5"/>`;
  }
  for (const [r, cc] of holes) body += `<circle cx="${pad + cc * c + c / 2}" cy="${pad + r * c + c / 2}" r="${f(c * 0.28)}" fill="${INK}"/>`;
  return wrap(n * c + pad * 2, n * c + pad * 2, body, o.label ?? 'an unfolded sheet with holes', 150);
}

export type FoldDir = 'L' | 'R' | 'U' | 'D';

/**
 * Picture of the folding steps: the sheet, each fold with an arrow, and the
 * final folded piece with a hole. Fold 'L' means "fold the right half over onto the left".
 */
export function foldSteps(n: number, folds: FoldDir[], hole: [number, number], o: { cell?: number; label?: string } = {}): string {
  const c = o.cell ?? 22;
  let w = n, h = n;
  let x = 10;
  let body = '';
  const top = 14;
  const H = n * c + top + 20;
  const arrowTo = (x0: number) => `<path d="M${x0} ${top + (n * c) / 2} h26" stroke="${INK}" stroke-width="3" marker-end="url(#ah)"/>`;
  body += `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="${INK}"/></marker></defs>`;
  for (let i = 0; i <= folds.length; i++) {
    const last = i === folds.length;
    body += `<rect x="${x}" y="${top}" width="${w * c}" height="${h * c}" fill="${i === 0 ? '#fff' : '#FFF2B3'}" stroke="${INK}" stroke-width="3"/>`;
    if (!last) {
      const d = folds[i];
      if (d === 'L' || d === 'R') body += `<line x1="${x + (w * c) / 2}" y1="${top}" x2="${x + (w * c) / 2}" y2="${top + h * c}" stroke="#D2337C" stroke-width="3" stroke-dasharray="6 5"/>`;
      else body += `<line x1="${x}" y1="${top + (h * c) / 2}" x2="${x + w * c}" y2="${top + (h * c) / 2}" stroke="#D2337C" stroke-width="3" stroke-dasharray="6 5"/>`;
      // Curved arrow showing which half moves.
      const cxm = x + (w * c) / 2, cym = top + (h * c) / 2;
      if (d === 'L') body += `<path d="M${cxm + (w * c) / 4} ${top - 2} Q ${cxm} ${top - 16} ${cxm - (w * c) / 4} ${top - 2}" fill="none" stroke="#D2337C" stroke-width="3" marker-end="url(#ah)"/>`;
      if (d === 'R') body += `<path d="M${cxm - (w * c) / 4} ${top - 2} Q ${cxm} ${top - 16} ${cxm + (w * c) / 4} ${top - 2}" fill="none" stroke="#D2337C" stroke-width="3" marker-end="url(#ah)"/>`;
      if (d === 'U') body += `<path d="M${x + w * c + 2} ${cym + (h * c) / 4} Q ${x + w * c + 16} ${cym} ${x + w * c + 2} ${cym - (h * c) / 4}" fill="none" stroke="#D2337C" stroke-width="3" marker-end="url(#ah)"/>`;
      if (d === 'D') body += `<path d="M${x + w * c + 2} ${cym - (h * c) / 4} Q ${x + w * c + 16} ${cym} ${x + w * c + 2} ${cym + (h * c) / 4}" fill="none" stroke="#D2337C" stroke-width="3" marker-end="url(#ah)"/>`;
      const nx = x + w * c + 24;
      body += arrowTo(nx);
      if (d === 'L' || d === 'R') w = w / 2; else h = h / 2;
      x = nx + 40;
    } else {
      body += `<circle cx="${x + hole[1] * c + c / 2}" cy="${top + hole[0] * c + c / 2}" r="${f(c * 0.3)}" fill="${INK}"/>`;
      x += w * c;
    }
  }
  return wrap(x + 10, H, body, o.label ?? 'folding steps and a punched hole', 560);
}

// ---------- fractions and chance ----------

export function pie(n: number, shaded: number[], o: { r?: number; fill?: string; label?: string } = {}): string {
  const r = o.r ?? 60, c = r + 5;
  let body = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    body += `<path d="M${c} ${c} L${f(c + r * Math.cos(a0))} ${f(c + r * Math.sin(a0))} A${r} ${r} 0 ${large} 1 ${f(c + r * Math.cos(a1))} ${f(c + r * Math.sin(a1))} Z" fill="${shaded.includes(i) ? FILL[o.fill ?? 'r'] : '#fff'}" stroke="${INK}" stroke-width="2.5"/>`;
  }
  return wrap(c * 2, c * 2, body, o.label ?? `a circle cut into ${n} equal parts`, 150);
}

export function spinner(sectors: { frac: number; fill: string; label?: string }[], o: { r?: number; label?: string } = {}): string {
  const r = o.r ?? 64, c = r + 6;
  let a = -Math.PI / 2;
  let body = '';
  for (const s of sectors) {
    const a1 = a + s.frac * Math.PI * 2;
    const large = s.frac > 0.5 ? 1 : 0;
    body += `<path d="M${c} ${c} L${f(c + r * Math.cos(a))} ${f(c + r * Math.sin(a))} A${r} ${r} 0 ${large} 1 ${f(c + r * Math.cos(a1))} ${f(c + r * Math.sin(a1))} Z" fill="${FILL[s.fill] ?? s.fill}" stroke="${INK}" stroke-width="2.5"/>`;
    if (s.label) {
      const m = (a + a1) / 2;
      body += `<text x="${f(c + r * 0.6 * Math.cos(m))}" y="${f(c + r * 0.6 * Math.sin(m))}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="${f(r * 0.28)}" fill="${INK}">${s.label}</text>`;
    }
    a = a1;
  }
  body += `<path d="M${c} ${c} l-6 -6 l6 -${f(r * 0.7)} l6 ${f(r * 0.7)} z" fill="${INK}"/>`;
  return wrap(c * 2, c * 2, body, o.label ?? 'a spinner', 160);
}

// ---------- helpers ----------

/** A row of number cards or boxes, e.g. digits on cards. */
export function cards(items: string[], o: { label?: string; w?: number; fill?: string } = {}): string {
  const w = o.w ?? 50, h = 64, g = 10;
  let body = '';
  items.forEach((t, i) => {
    const x = 4 + i * (w + g);
    body += `<rect x="${x}" y="4" width="${w}" height="${h}" rx="10" fill="${FILL[o.fill ?? 'y'] ?? o.fill}" stroke="${INK}" stroke-width="3"/>`;
    body += `<text x="${x + w / 2}" y="${4 + h / 2 + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="32" fill="${INK}">${t}</text>`;
  });
  return wrap(items.length * (w + g) - g + 8, h + 8, body, o.label ?? `cards: ${items.join(', ')}`, 520);
}

export function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

/** Free-form SVG with the standard wrapper. */
export function raw(w: number, h: number, body: string, label: string, maxW?: number): string {
  return wrap(w, h, body, label, maxW);
}
export { INK };
