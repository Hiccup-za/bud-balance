import { describe, expect, it } from 'vitest';
import { dotColumnRows } from './chartDots';

describe('dotColumnRows', () => {
  it('returns 0 for zero spend', () => {
    expect(dotColumnRows(0, 100, 14)).toBe(0);
  });

  it('scales rows to max', () => {
    expect(dotColumnRows(100, 100, 14)).toBe(14);
    expect(dotColumnRows(50, 100, 14)).toBe(7);
  });
});