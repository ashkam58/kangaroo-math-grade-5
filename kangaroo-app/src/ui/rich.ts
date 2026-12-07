// Renders the light markup used in questions and explanations:
//   **bold**   {3/4} as a stacked fraction   blank line = new paragraph
// Everything is escaped first, so question text can never inject HTML.

import { esc } from './h';

export function richHTML(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((para) => {
      let s = esc(para);
      s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      s = s.replace(/\{(\d+|[a-z?□]+)\/(\d+|[a-z?□]+)\}/g,
        '<span class="frac" role="math" aria-label="$1 over $2"><span class="frac__n">$1</span><span class="frac__d">$2</span></span>');
      s = s.replace(/\n/g, '<br>');
      return `<p>${s}</p>`;
    })
    .join('');
}

export function rich(text: string, cls = 'rich'): HTMLDivElement {
  const d = document.createElement('div');
  d.className = cls === 'rich' ? 'rich' : `rich ${cls}`;
  d.innerHTML = richHTML(text);
  return d;
}

/** Plain text for aria-labels and summaries (fractions read as "3/4"). */
export function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\{([^/}]+)\/([^}]+)\}/g, '$1/$2');
}
