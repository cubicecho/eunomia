import { afterEach, describe, expect, it, vi } from 'vitest';
import { daysInRange, instantIn, localIn, rangeOfLastDays, shortDay } from '@/lib/time';

describe('rangeOfLastDays', () => {
  afterEach(() => vi.useRealTimers());

  it("ends after today in the user's zone", () => {
    vi.useFakeTimers({ now: new Date('2026-08-26T01:00:00Z') });
    expect(rangeOfLastDays(7, 'America/Chicago')).toEqual({ from: '2026-08-19', to: '2026-08-26' });
    expect(rangeOfLastDays(1, 'Pacific/Kiritimati')).toEqual({
      from: '2026-08-26',
      to: '2026-08-27',
    });
  });
});

describe('calendar arithmetic', () => {
  it('counts whole days across a DST change and month ends', () => {
    // US clocks go back on 2026-11-01; a local-midnight Date would drift an hour.
    expect(daysInRange({ from: '2026-10-25', to: '2026-11-08' })).toBe(14);
    expect(daysInRange({ from: '2026-02-28', to: '2026-03-01' })).toBe(1);
    expect(daysInRange({ from: 'not a day', to: '2026-03-01' })).toBe(1);
  });

  it('labels a date by the date, not by an instant', () => {
    expect(shortDay('2026-08-10')).toMatch(/10/);
    expect(shortDay('garbage')).toBe('garbage');
    expect(shortDay('2026-02-31')).toBe('2026-02-31');
  });
});

describe('instantIn / localIn', () => {
  it("reads a wall-clock time in the user's zone, not the browser's", () => {
    expect(instantIn('2026-08-11T09:30', 'Asia/Tokyo').toISOString()).toBe(
      '2026-08-11T00:30:00.000Z',
    );
    expect(instantIn('2026-08-11', 'America/Chicago').toISOString()).toBe(
      '2026-08-11T05:00:00.000Z',
    );
    expect(localIn(new Date('2026-08-11T00:30:00Z'), 'Asia/Tokyo')).toBe('2026-08-11T09:30');
    expect(Number.isNaN(instantIn('yesterday', 'UTC').getTime())).toBe(true);
  });

  it('lands on the right side of a DST change', () => {
    // US clocks go back at 02:00 on 2026-11-01: midnight is still CDT (-5),
    // noon is CST (-6).
    expect(instantIn('2026-11-01', 'America/Chicago').toISOString()).toBe(
      '2026-11-01T05:00:00.000Z',
    );
    expect(instantIn('2026-11-01T12:00', 'America/Chicago').toISOString()).toBe(
      '2026-11-01T18:00:00.000Z',
    );
    const round = new Date('2026-03-08T15:00:00Z');
    expect(instantIn(localIn(round, 'America/Chicago'), 'America/Chicago')).toEqual(round);
  });
});
