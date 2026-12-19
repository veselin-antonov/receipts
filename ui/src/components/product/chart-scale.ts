import type { StorePrice } from '@/lib/types';

// A store's dots take the main colour of its logo (src/assets/store-icons.svg),
// by icon id. Stores whose logos share a colour share a family: only the first
// of them on a graph gets it. Billa's yellow is darkened to show on white.
const BRAND_COLOURS: Record<string, { colour: string; family: string }> = {
  lidl: { colour: '#0050AA', family: 'blue' },
  kaufland: { colour: '#E10915', family: 'red' },
  cba: { colour: '#ED1C24', family: 'red' },
  bulmag: { colour: '#E1001A', family: 'red' },
  billa: { colour: '#E5B800', family: 'yellow' },
  sopharmacy: { colour: '#53AE47', family: 'green' },
  benu: { colour: '#1D3276', family: 'navy' },
};

// The theme's five chart colours, for a store without a known logo or whose
// logo colour another store on the graph already has.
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

// Each store's colour, in the api's order (cheapest first): its logo's
// colour, else the next theme colour. A sixth theme colour repeats the first;
// the legend still names each store.
export const storeColours = (stores: StorePrice[]) => {
  const colours = new Map<string, string>();
  const takenFamilies = new Set<string>();
  let nextTheme = 0;
  for (const { store } of stores) {
    const brand = store.iconID ? BRAND_COLOURS[store.iconID] : undefined;
    if (brand && !takenFamilies.has(brand.family)) {
      takenFamilies.add(brand.family);
      colours.set(store.id, brand.colour);
    } else {
      colours.set(store.id, THEME_COLOURS[nextTheme % THEME_COLOURS.length]!);
      nextTheme++;
    }
  }
  return colours;
};
