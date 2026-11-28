/**
 * Durations, wall-clock times in the user's zone, and the range the dashboard asks the server for.
 * Calendar days themselves (today, the day a moment fell on, adding days) are `@/lib/day`'s.
 */

import { addDays, daysBetween, parseDay, today } from '@/lib/day';

export function formatSeconds(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  // "5h 0m" is a rounding artifact pretending to be precision.
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Hours as a number, for chart axes and tooltips that do their own units. */
export const toHours = (seconds: number): number => seconds / 3600;

/** The zone this browser runs in — what the Settings tab offers a user. */
export const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The wall clock in `timeZone` at an instant, as its numeric parts. */
function wallClock(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';
  return {
    year: part('year'),
    month: part('month'),
    day: part('day'),
    hour: part('hour'),
    minute: part('minute'),
  };
}

/**
 * 'YYYY-MM-DDTHH:MM' of an instant in `timeZone` — what a datetime-local input
 * shows, in the user's zone rather than the browser's.
 */
export function localIn(instant: Date, timeZone: string): string {
  const wall = wallClock(instant, timeZone);
  return `${wall.year}-${wall.month}-${wall.day}T${wall.hour}:${wall.minute}`;
}

/**
 * The instant a wall-clock time ('YYYY-MM-DD' or 'YYYY-MM-DDTHH:MM') names in
 * `timeZone` — the inverse of localIn, for a deletion that has to say exactly
 * where it starts. Intl only converts the other way, so it guesses with the
 * zone's offset and corrects once: across a DST change the offset at the
 * answer is not the offset at the guess. A time the change skipped (02:30 on
 * a spring-forward night) lands on the far side of the gap.
 */
export function instantIn(local: string, timeZone: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(local);
  if (!match) return new Date(Number.NaN);
  const [year, month, day, hour = 0, minute = 0] = match.slice(1).map((part) => Number(part ?? 0));
  const wall = Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1, hour, minute);
  const offsetAt = (at: number): number => {
    const clock = wallClock(new Date(at), timeZone);
    const asUtc = Date.UTC(+clock.year, +clock.month - 1, +clock.day, +clock.hour, +clock.minute);
    return asUtc - Math.floor(at / 60_000) * 60_000;
  };
  const guess = wall - offsetAt(wall);
  return new Date(wall - offsetAt(guess));
}

/**
 * 'YYYY-MM-DD' → 'Mon 25', for axis ticks: the date as written, in no zone. `formatDay` has no
 * weekday-and-date style, so this one stays; it reads the day's UTC midnight in UTC, as
 * `formatDay` does.
 */
export function shortDay(day: string): string {
  if (parseDay(day) === undefined) return day;
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export interface DateRange {
  from: string;
  to: string;
}

/**
 * Ranges are half-open [from, to) whole days in the user's time zone (`me`'s
 * effectiveTimeZone). The server reads the dates as days there, so "today" has
 * to be today there — asking for the browser's or UTC's cut the evening off
 * for anyone whose zone was behind it.
 */
export function rangeOfLastDays(days: number, timeZone: string): DateRange {
  const to = addDays(today(timeZone), 1); // exclusive, so today counts
  return { from: addDays(to, -days), to };
}

/**
 * Everything ever recorded, as a range.
 *
 * The dashboard plots windows; the merge view is an inventory of names, and
 * the name someone came to fix is usually the one that stopped appearing. The
 * floor is a date no agent's history predates rather than an unbounded query —
 * the server's aggregates take whole days, and there is no "all" to ask for.
 */
export function rangeOfEverything(timeZone: string): DateRange {
  return { from: '2000-01-01', to: addDays(today(timeZone), 1) };
}

/** Whole days covered by a [from, to) range; at least 1. */
export function daysInRange(range: DateRange): number {
  const from = parseDay(range.from);
  const to = parseDay(range.to);
  if (from === undefined || to === undefined) return 1;
  return Math.max(1, daysBetween(from, to));
}
