import type { StorePrice } from '@/lib/types';

// The theme's five chart colours, one per store.
const THEME_COLOURS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];
export const NO_STORE_COLOUR = 'var(--muted-foreground)';

// An ISO date as a count of days, for spacing dots by time.
export const dayNumber = (isoDate: string) => {
  const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
};

// About four round tick values that cover [min, max]: steps of 1, 2, 2.5 or
// 5 times a power of ten.
export const priceTicks = (min: number, max: number) => {
  const span = max - min || Math.abs(max) * 0.2 || 1;
  const rough = span / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ??
    10 * power;
  // Counted in whole steps, with a little slack, so that 2.4 / 0.05 coming
  // out as 47.999… does not add a step below.
  const single = max === min ? 1 : 0;
  const low = Math.floor(min / step + 1e-9) - single;
  const high = Math.ceil(max / step - 1e-9) + single;
  const decimals = Math.max(0, 1 - Math.floor(Math.log10(step)));
  const ticks: number[] = [];
  for (let i = low; i <= high; i++) {
    ticks.push(Number((i * step).toFixed(decimals)));
  }
  return ticks;
};

// Each store's colour, in the api's order (cheapest first). A sixth store
// repeats the first colour; the legend still names each.
export const storeColours = (stores: StorePrice[]) =>
  new Map(
    stores.map(({ store }, i) => [
      store.id,
      THEME_COLOURS[i % THEME_COLOURS.length]!,
    ])
  );
