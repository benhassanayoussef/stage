function toYmd(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseYmd(value: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return null;
}

export function todayDated(): string {
  return toYmd(new Date());
}

export function tomorrowDated(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toYmd(d);
}

export function isTodayDated(value: string | null | undefined): boolean {
  if (value == null || value === '') return false;
  return parseYmd(value) === todayDated();
}

/** True when the value matches the given YYYY-MM-DD date. */
export function isDated(
  value: string | null | undefined,
  ymd: string,
): boolean {
  if (value == null || value === '') return false;
  return parseYmd(value) === ymd;
}

/** Format a YYYY-MM-DD date for display (Arabic long date). */
export function formattedDated(ymd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return ymd;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return new Intl.DateTimeFormat('ar', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function isTomorrowDated(value: string | null | undefined): boolean {
  if (value == null || value === '') return false;
  return parseYmd(value) === tomorrowDated();
}

export function isoToday(): string {
  return todayDated();
}

export function isoTomorrow(): string {
  return tomorrowDated();
}

export function formattedTomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return new Intl.DateTimeFormat('ar', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formattedToday(): string {
  return new Intl.DateTimeFormat('ar', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}
