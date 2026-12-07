// Plain calendar dates as 'YYYY-MM-DD' strings in the device's local time.
// Using strings (not Date objects) keeps time zones and daylight saving out of the way.

export type ISODate = string;

export function toISO(d: Date): ISODate {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0); // noon: safe from DST edges
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  const ms = fromISO(b).getTime() - fromISO(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** 0 = Sunday ... 6 = Saturday */
export function dow(s: ISODate): number {
  return fromISO(s).getDay();
}

export function isValidISO(s: unknown): s is ISODate {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISO(fromISO(s)) === s;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function monthName(m: number): string { return MONTHS[m]; }
export function dayName(s: ISODate): string { return DAYS[dow(s)]; }
export function shortDay(s: ISODate): string { return DAYS[dow(s)].slice(0, 3); }

/** "Monday 7 December" */
export function prettyDate(s: ISODate, withYear = false): string {
  const d = fromISO(s);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
}

/** "7 Dec" */
export function shortDate(s: ISODate): string {
  const d = fromISO(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

/** The third Thursday of March in a given year: the usual Kangaroo day. */
export function thirdThursdayOfMarch(year: number): ISODate {
  const first = new Date(year, 2, 1, 12);
  const offset = (4 - first.getDay() + 7) % 7; // 4 = Thursday
  return toISO(new Date(year, 2, 1 + offset + 14, 12));
}
