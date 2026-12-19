import { describe, expect, it } from 'vitest';

import { dayNumber, priceTicks } from '@/components/product/chart-scale';

describe('priceTicks', () => {
  it('covers the prices with round steps', () => {
    expect(priceTicks(2.4, 2.49)).toEqual([2.4, 2.45, 2.5]);
    expect(priceTicks(1.2, 3.9)).toEqual([1, 2, 3, 4]);
  });

  it('spreads around a single price instead of dividing by zero', () => {
    const ticks = priceTicks(2.49, 2.49);
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks[0]).toBeLessThan(2.49);
    expect(ticks[ticks.length - 1]).toBeGreaterThan(2.49);
  });
});

describe('dayNumber', () => {
  it('counts whole days, whatever the time zone', () => {
    expect(dayNumber('2026-03-01') - dayNumber('2026-02-28')).toBe(1);
  });
});
