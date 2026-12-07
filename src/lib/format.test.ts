import { describe, expect, it } from 'vitest';
import { formatChartWeekLabel, formatDate, formatDateTime } from './format';
import { startOfZonedWeek } from './timezone';

describe('SA date formatting', () => {
  it('omits leading zero on day for dates', () => {
    expect(formatDate('2026-12-05T20:30:00.000Z')).toMatch(/^5 Dec 2026$/);
    expect(formatDate('2026-11-02T10:00:00.000Z')).toMatch(/^2 Nov 2026$/);
  });

  it('formats date-time with comma before time', () => {
    expect(formatDateTime('2026-12-05T20:30:00.000Z')).toBe('5 Dec 2026, 22:30');
  });
});

describe('formatChartWeekLabel', () => {
  it('labels the Monday that starts the week', () => {
    const now = new Date('2026-12-06T14:00:00.000Z');
    const monday = startOfZonedWeek(now);
    expect(formatChartWeekLabel(monday)).toMatch(/30 Nov/);
  });
});