import { describe, expect, it } from 'vitest';

import {
  dayNumber,
  priceTicks,
  storeColours,
} from '@/components/product/chart-scale';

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

describe('storeColours', () => {
  const store = (id: string, iconID: string | null) => ({
    store: { id, name: id, iconID },
    count: 1,
    typicalUnitPriceEur: 1,
    lowestUnitPriceEur: 1,
    last: { purchaseId: id, unitPriceEur: 1, store: null, date: '2026-01-01' },
  });

  it("takes each store's logo colour", () => {
    const colours = storeColours([store('a', 'lidl'), store('b', 'kaufland')]);
    expect(colours.get('a')).toBe('#0050AA');
    expect(colours.get('b')).toBe('#E10915');
  });

  it('gives a theme colour to a store without a logo or whose colour is taken', () => {
    const colours = storeColours([
      store('a', 'kaufland'),
      store('b', 'cba'),
      store('c', null),
      store('d', 'unknown'),
    ]);
    expect(colours.get('a')).toBe('#E10915');
    expect(colours.get('b')).toBe('var(--chart-1)');
    expect(colours.get('c')).toBe('var(--chart-2)');
    expect(colours.get('d')).toBe('var(--chart-3)');
  });
});
