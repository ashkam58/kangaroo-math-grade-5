// Settings: contest date with a live countdown, plan options, sound and motion,
// and backup (Export / Import).

import { exportJSON, get, parseBackup, replace, resetAll, today, update, storageWorks } from '../core/store';
import { isValidISO, prettyDate, thirdThursdayOfMarch } from '../core/dates';
import { countdown } from '../plan/calendar';
import { applyMotionClass } from '../ui/fx';
import { toast } from '../ui/fx';
import { h } from '../ui/h';
import { icon } from '../ui/icons';
import { roo } from '../ui/mascot';
import { rerender } from '../ui/shell';

function switchRow(label: string, help: string, checked: boolean, onChange: (v: boolean) => void): HTMLElement {
  const input = h('input', { type: 'checkbox', role: 'switch' }) as HTMLInputElement;
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch' }, input, h('span', { class: 'switch__track', 'aria-hidden': 'true' }), h('span', null, h('b', null, label), h('small', null, help)));
}

export function settingsPage(root: HTMLElement) {
  const s = get().settings;

  root.append(h('div', { class: 'page-title' }, roo('gear', 'think'), h('div', null, h('h1', null, 'Settings'), h('p', null, 'Contest date, plan options, sound, and backups.'))));

  if (!storageWorks()) {
    root.append(h('div', { class: 'banner banner--tip' }, icon('info'), h('div', null, h('b', null, 'This browser is not saving progress. '), 'Private browsing can block storage. Use Export often, or open the app in a normal window.')));
  }

  // --- contest date ---
  const live = h('span', { class: 'mini-count', 'aria-live': 'off' });
  const tick = () => {
    const c = countdown(get().settings.contestDate, new Date());
    live.textContent = c.past ? 'Contest day has arrived!' : `${c.days} d ${String(c.hours).padStart(2, '0')} h ${String(c.minutes).padStart(2, '0')} m ${String(c.seconds).padStart(2, '0')} s`;
  };
  tick();
  const timer = window.setInterval(tick, 1000);

  const dateInput = h('input', { class: 'input', type: 'date', id: 'contest-date', value: s.contestDate, min: '2026-12-08', max: '2027-12-31' }) as HTMLInputElement;
  const dateText = h('p', { class: 'help' }, prettyDate(s.contestDate, true));
  dateInput.addEventListener('change', () => {
    const v = dateInput.value;
    if (!isValidISO(v) || v <= get().settings.startDate) { toast('Pick a date after the start of the plan.', 'tip'); dateInput.value = get().settings.contestDate; return; }
    update((st) => { st.settings.contestDate = v; });
    dateText.textContent = prettyDate(v, true);
    tick();
    toast('Contest date saved. The plan has re-flowed.', 'good');
  });
  const third = thirdThursdayOfMarch(2027);

  const contest = h('section', { class: 'sticker', style: { background: '#FFF4D1' } },
    h('h2', null, 'Contest date'),
    h('div', { class: 'field' },
      h('label', { for: 'contest-date' }, 'Kangaroo Day'),
      dateInput, dateText,
      h('p', { class: 'help' }, `The contest is usually the third Thursday of March (${prettyDate(third, true)}). It is not confirmed yet, so check mathkangaroo.ca and change it here if needed. The whole plan re-flows to the new date.`)),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Countdown'), live),
    h('button', { class: 'btn btn--small btn--white', type: 'button', onclick: () => { dateInput.value = third; dateInput.dispatchEvent(new Event('change')); } }, 'Use the third Thursday'));

  // --- name and plan ---
  const nameInput = h('input', { class: 'input', id: 'student-name', value: s.studentName, maxlength: '24', autocomplete: 'off' }) as HTMLInputElement;
  nameInput.addEventListener('change', () => update((st) => { st.settings.studentName = nameInput.value.trim() || 'Ayyanesh'; }));
  const warm = h('input', { class: 'input', id: 'warm-min', type: 'number', min: '3', max: '10', value: String(s.warmupMinutes), style: 'max-width:140px' }) as HTMLInputElement;
  warm.addEventListener('change', () => update((st) => { st.settings.warmupMinutes = Math.min(10, Math.max(3, Number(warm.value) || 6)); }));

  const plan = h('section', { class: 'sticker', style: { background: '#F1EEFF' } },
    h('h2', null, 'The plan'),
    h('div', { class: 'field' }, h('label', { for: 'student-name' }, 'Student name'), nameInput),
    h('div', { class: 'field' }, h('label', { for: 'warm-min' }, 'Warm-up sprint length (minutes)'), warm),
    switchRow('Friday spatial snack', 'In Phases 1–2, Friday warm-ups are 10 minutes in a spatial lab.', s.spatialSnackFridays, (v) => update((st) => { st.settings.spatialSnackFridays = v; })),
    switchRow('Past papers as mocks', 'In Phases 3–4, some Saturdays use the real 2020–2023 papers.', s.pastPaperMocks, (v) => update((st) => { st.settings.pastPaperMocks = v; })),
    switchRow('Holiday light days', '24 Dec, 25 Dec and 1 Jan get only a short warm-up and cards.', s.lightDays.length > 0, (v) => update((st) => { st.settings.lightDays = v ? ['2026-12-24', '2026-12-25', '2027-01-01'] : []; })));

  // --- sound and motion ---
  const motionSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Animation' });
  const motionOpts: [typeof s.motion, string][] = [['auto', 'Follow device'], ['reduce', 'Calm'], ['full', 'Full']];
  const paintSeg = () => motionSeg.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(get().settings.motion === motionOpts[i][0])));
  motionOpts.forEach(([v, label]) => motionSeg.append(h('button', { type: 'button', onclick: () => { update((st) => { st.settings.motion = v; }); applyMotionClass(); paintSeg(); } }, label)));
  paintSeg();

  const sound = h('section', { class: 'sticker', style: { background: '#E9F7FF' } },
    h('h2', null, 'Sound and motion'),
    switchRow('Sound effects', 'Little beeps for right answers, stars and timers.', !s.muted, (v) => update((st) => { st.settings.muted = !v; })),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Animation'), motionSeg,
      h('p', { class: 'help' }, '"Follow device" respects the reduce-motion setting on this tablet or laptop.')));

  // --- backup ---
  const fileInput = h('input', { type: 'file', accept: '.json,application/json', class: 'sr-only', id: 'import-file' }) as HTMLInputElement;
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    const res = parseBackup(await f.text());
    fileInput.value = '';
    if (!res.ok || !res.state) { toast(res.message, 'tip', 5000); return; }
    if (!confirm(`${res.message}\n\nReplace the progress on this device with the backup?`)) return;
    replace(res.state);
    applyMotionClass();
    toast('Backup restored.', 'good');
    rerender();
  });

  const backup = h('section', { class: 'sticker', style: { background: '#D6F5E2' } },
    h('h2', null, 'Backup'),
    h('p', null, 'Progress is saved in this browser only. Export a backup each week (the Parent corner will remind you), and use Import to move progress to another device.'),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn btn--good', type: 'button', onclick: exportBackup }, icon('download'), 'Export backup'),
      h('label', { class: 'btn btn--white', for: 'import-file', tabindex: '0', role: 'button', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } } }, icon('upload'), 'Import backup'),
      fileInput));

  // --- testing ---
  const pretend = h('input', { class: 'input', type: 'date', id: 'pretend', value: s.pretendToday }) as HTMLInputElement;
  pretend.addEventListener('change', () => { update((st) => { st.settings.pretendToday = isValidISO(pretend.value) ? pretend.value : ''; }); toast(pretend.value ? `Pretending today is ${pretend.value}` : 'Using the real date', 'info'); });
  const testing = h('section', { class: 'sticker' },
    h('details', { class: 'testing' },
      h('summary', null, 'For parents and testing'),
      h('div', { class: 'field', style: 'margin-top:14px' }, h('label', { for: 'pretend' }, 'Pretend today is'), pretend,
        h('p', { class: 'help' }, `Real date: ${prettyDate(today(), true)}. Leave empty to use the real date.`),
        h('button', { class: 'btn btn--small btn--white', type: 'button', onclick: () => { pretend.value = ''; pretend.dispatchEvent(new Event('change')); } }, 'Use the real date')),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Start again'),
        h('p', { class: 'help' }, 'Deletes all progress on this device. Export a backup first.'),
        h('button', { class: 'btn btn--small', type: 'button', style: { '--c': '#FFE6D3' }, onclick: () => {
          if (confirm('Delete ALL progress on this device? This cannot be undone unless you have an exported backup.')) { resetAll(); applyMotionClass(); toast('Progress cleared.', 'info'); rerender(); }
        } }, 'Clear all progress'))));

  root.append(h('div', { class: 'settings-grid' }, contest, plan, sound, backup, testing));
  return () => clearInterval(timer);
}

export function exportBackup() {
  const blob = new Blob([exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  const name = (get().settings.studentName || 'student').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  a.href = URL.createObjectURL(blob);
  a.download = `kangaroo-coach-${name}-${today()}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast('Backup saved to your Downloads folder.', 'good');
}
