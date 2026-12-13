import { BadRequestException } from '@nestjs/common';

const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's local date as YYYY-MM-DD. */
export function todayYmd(): string {
  return toYmd(new Date());
}

/** Tomorrow's local date as YYYY-MM-DD (the default sync date). */
export function tomorrowYmd(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toYmd(date);
}

function assertRealDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new BadRequestException(`Date invalide : ${value}`);
  }
  return value;
}

/**
 * Parse an optional `date` query parameter.
 * Returns null when no date was provided so callers can keep "all rows" semantics.
 */
export function parseOptionalDate(input?: string | null): string | null {
  if (input == null || input.trim() === '') return null;
  const trimmed = input.trim();
  if (!YMD_PATTERN.test(trimmed)) {
    throw new BadRequestException(
      'Le paramètre date doit être au format YYYY-MM-DD',
    );
  }
  return assertRealDate(trimmed);
}

/** Resolve the sync date: the given YYYY-MM-DD date, or tomorrow by default. */
export function resolveSyncDate(input?: string | null): string {
  return parseOptionalDate(input) ?? tomorrowYmd();
}

/** Convert YYYY-MM-DD to the DD/MM/YYYY format used by the ORDS paths. */
export function toOrdsDate(ymd: string): string {
  const [year, month, day] = ymd.split('-');
  return `${day}/${month}/${year}`;
}
