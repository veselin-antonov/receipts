import { describe, expect, it } from 'vitest';

import {
  formatDate,
  formatEur,
  formatQuantity,
  formatUnitPrice,
  parseDecimal,
  toIsoDate,
} from '@/lib/format';

// Intl separates the amount and the sign with a narrow no-break space.
const normalizeSpaces = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('formatEur', () => {
  it('rounds a full-precision amount to cents only for display', () => {
    // 12.65 BGN as the API serves it, converted but unrounded.
    expect(normalizeSpaces(formatEur(6.467842297132164))).toBe('6,47 €');
  });

  it('renders whole amounts with two decimals', () => {
    expect(normalizeSpaces(formatEur(3))).toBe('3,00 €');
  });

  it('renders nothing for a missing amount rather than NaN', () => {
    expect(formatEur(undefined)).toBe('');
    expect(formatEur('3,29 лв.')).toBe('');
  });
});

describe('formatDate', () => {
  it('renders an ISO date day-first', () => {
    expect(formatDate('2025-10-27')).toBe('27.10.2025');
  });

  it('renders nothing for anything that is not an ISO date', () => {
    expect(formatDate(undefined)).toBe('');
    expect(formatDate('27.10.25 г.')).toBe('');
  });
});

describe('toIsoDate', () => {
  it('sends the picked calendar day, not its UTC instant', () => {
    // Local midnight, as a date picker produces. In Sofia this instant is
    // 21:00 or 22:00 UTC the day before; toISOString() would send that day.
    expect(toIsoDate(new Date(2026, 0, 1))).toBe('2026-01-01');
    expect(toIsoDate(new Date(2026, 8, 23, 0, 0, 0))).toBe('2026-09-23');
  });

  it('round-trips through formatDate', () => {
    expect(formatDate(toIsoDate(new Date(2025, 9, 27)))).toBe('27.10.2025');
  });

  it('returns null for anything that is not a valid Date', () => {
    expect(toIsoDate('')).toBeNull();
    expect(toIsoDate(new Date('nope'))).toBeNull();
  });
});

describe('parseDecimal', () => {
  it('accepts a Bulgarian comma and a dot alike', () => {
    expect(parseDecimal('2,49')).toBe(2.49);
    expect(parseDecimal('2.49')).toBe(2.49);
    expect(parseDecimal(' 3 ')).toBe(3);
    expect(parseDecimal(',5')).toBe(0.5);
  });

  it('passes numbers through', () => {
    expect(parseDecimal(8.99)).toBe(8.99);
  });

  it('returns NaN for anything else, so the caller can refuse it', () => {
    expect(parseDecimal('abc')).toBeNaN();
    expect(parseDecimal('')).toBeNaN();
    expect(parseDecimal('1,2,3')).toBeNaN();
    expect(parseDecimal(undefined)).toBeNaN();
  });
});

describe('formatQuantity', () => {
  it('renders a weighed quantity with a decimal comma and its unit', () => {
    expect(formatQuantity(0.742, 'KILOGRAM')).toBe('0,742 кг');
  });

  it('renders whole pieces without decimals', () => {
    expect(formatQuantity(2, 'PIECE')).toBe('2 бр.');
  });

  it('renders nothing for a purchase without a quantity', () => {
    expect(formatQuantity(null, null)).toBe('');
    expect(formatQuantity(1, 'BUSHEL')).toBe('');
  });
});

describe('formatUnitPrice', () => {
  it('names what the price is per', () => {
    expect(normalizeSpaces(formatUnitPrice(2.4949, 'KILOGRAM'))).toBe(
      '2,49 € / кг'
    );
    expect(normalizeSpaces(formatUnitPrice(1.45, 'PIECE'))).toBe(
      '1,45 € / бр.'
    );
  });

  it('renders the amount alone without a unit, and nothing without an amount', () => {
    expect(normalizeSpaces(formatUnitPrice(1.45, null))).toBe('1,45 €');
    expect(formatUnitPrice(null, 'LITER')).toBe('');
  });
});
