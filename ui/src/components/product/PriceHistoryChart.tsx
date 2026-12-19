import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  dayNumber,
  NO_STORE_COLOUR,
  priceTicks,
  storeColours,
} from '@/components/product/chart-scale';
import StoreIcon from '@/components/ui/store-icon';
import { formatAmount, formatDate, formatUnitPrice } from '@/lib/format';
import type { PricePoint, PriceUnit, Store, StorePrice } from '@/lib/types';

// Drawn in a fixed coordinate space that the SVG scales to its width.
const WIDTH = 320;
const HEIGHT = 180;
const PAD = { top: 12, right: 12, bottom: 24, left: 40 };
const DOT_RADIUS = 5;

// One dot per comparable purchase, over time, coloured by store. A dot whose
// quantity the legacy migration assumed is hollow. The typical (median) price
// is a dashed line. Tapping a dot names its price, store and date below.
export const PriceHistoryChart = ({
  series,
  stores,
  unit,
  typicalUnitPriceEur,
}: {
  series: PricePoint[];
  stores: StorePrice[];
  unit: PriceUnit | null;
  typicalUnitPriceEur: number;
}) => {
  const { t } = useTranslation('product');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const colours = storeColours(stores);
  const storesById = new Map<string, Store>(
    stores.map((s) => [s.store.id, s.store])
  );
  const colourOf = (point: PricePoint) =>
    (point.storeId && colours.get(point.storeId)) ?? NO_STORE_COLOUR;
  const storeName = (point: PricePoint) =>
    (point.storeId && storesById.get(point.storeId)?.name) ??
    t('verdict.noStore');

  const prices = series.map((p) => p.unitPriceEur);
  const ticks = priceTicks(Math.min(...prices), Math.max(...prices));
  const yMin = ticks[0] ?? 0;
  const yMax = ticks[ticks.length - 1] ?? 1;
  const days = series.map((p) => dayNumber(p.date));
  const firstDay = Math.min(...days);
  const lastDay = Math.max(...days);
  const firstDate = series[0]?.date;
  const lastDate = series[series.length - 1]?.date;

  // Dots are kept clear of the axis labels and the edge.
  const inset = DOT_RADIUS + 4;
  const plotWidth = WIDTH - PAD.left - PAD.right - 2 * inset;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  // A single day is drawn in the middle.
  const x = (day: number) =>
    lastDay === firstDay
      ? PAD.left + inset + plotWidth / 2
      : PAD.left +
        inset +
        ((day - firstDay) / (lastDay - firstDay)) * plotWidth;
  const y = (price: number) =>
    PAD.top + (1 - (price - yMin) / (yMax - yMin)) * plotHeight;

  const selected = series.find((p) => p.purchaseId === selectedId);
  const pointLabel = (point: PricePoint) =>
    t('chart.point', {
      price: formatUnitPrice(point.unitPriceEur, unit),
      store: storeName(point),
      date: formatDate(point.date),
    });
  const hasAssumed = series.some((p) => p.quantityAssumed);
  const hasNoStore = series.some((p) => !p.storeId);

  return (
    <figure className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label={t('chart.label')}
        className="h-auto w-full overflow-visible"
      >
        {ticks.map((tick) => (
          <g key={tick} className="text-muted-foreground">
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--border)"
            />
            <text
              x={PAD.left - 6}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={10}
              fill="currentColor"
            >
              {formatAmount(tick)}
            </text>
          </g>
        ))}
        <line
          x1={PAD.left}
          x2={WIDTH - PAD.right}
          y1={y(typicalUnitPriceEur)}
          y2={y(typicalUnitPriceEur)}
          stroke="var(--foreground)"
          strokeDasharray="4 3"
          opacity={0.5}
        />
        <g className="text-muted-foreground" fontSize={10} fill="currentColor">
          <text x={PAD.left} y={HEIGHT - 6}>
            {formatDate(firstDate)}
          </text>
          {lastDay !== firstDay && (
            <text x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end">
              {formatDate(lastDate)}
            </text>
          )}
        </g>
        {series.map((point) => {
          const colour = colourOf(point);
          const isSelected = point.purchaseId === selectedId;
          return (
            <circle
              key={point.purchaseId}
              role="button"
              tabIndex={0}
              aria-label={pointLabel(point)}
              aria-pressed={isSelected}
              cx={x(dayNumber(point.date))}
              cy={y(point.unitPriceEur)}
              r={isSelected ? DOT_RADIUS + 2 : DOT_RADIUS}
              fill={point.quantityAssumed ? 'var(--background)' : colour}
              stroke={colour}
              strokeWidth={2}
              className="cursor-pointer outline-none focus-visible:stroke-[var(--ring)]"
              onClick={() =>
                setSelectedId(isSelected ? null : point.purchaseId)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setSelectedId(isSelected ? null : point.purchaseId);
                }
              }}
            />
          );
        })}
      </svg>
      <p
        aria-live="polite"
        className="min-h-5 text-center text-sm font-medium tabular-nums"
      >
        {selected && pointLabel(selected)}
      </p>
      <figcaption>
        <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {stores.map((s) => (
            <li key={s.store.id} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-3 rounded-full"
                style={{ backgroundColor: colours.get(s.store.id) }}
              />
              <StoreIcon iconId={s.store.iconID} size={16} />
              {s.store.name}
            </li>
          ))}
          {hasNoStore && (
            <li className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-3 rounded-full"
                style={{ backgroundColor: NO_STORE_COLOUR }}
              />
              {t('verdict.noStore')}
            </li>
          )}
          {hasAssumed && (
            <li className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="border-muted-foreground size-3 rounded-full border-2"
              />
              {t('chart.assumedLegend')}
            </li>
          )}
        </ul>
      </figcaption>
    </figure>
  );
};
