import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CartesianGrid,
  ReferenceLine,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from 'recharts';

import {
  dayNumber,
  NO_STORE_COLOUR,
  priceTicks,
  storeColours,
} from '@/components/product/chart-scale';
import StoreIcon from '@/components/ui/store-icon';
import { formatAmount, formatDate, formatUnitPrice } from '@/lib/format';
import type { PricePoint, PriceUnit, Store, StorePrice } from '@/lib/types';

// Drawn at a fixed size that the SVG scales to its container's width.
const WIDTH = 320;
const HEIGHT = 180;
const DOT_RADIUS = 5;

interface ChartPoint extends PricePoint {
  day: number;
}

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: ChartPoint;
  colour: string;
  label: string;
  selected: boolean;
  onToggle: () => void;
}

// One purchase's dot: filled with its store's colour, hollow when the
// quantity was assumed, and a button that names the purchase when tapped.
const Dot = ({
  cx,
  cy,
  payload,
  colour,
  label,
  selected,
  onToggle,
}: DotProps) =>
  cx === undefined || cy === undefined || !payload ? null : (
    <circle
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      cx={cx}
      cy={cy}
      r={selected ? DOT_RADIUS + 2 : DOT_RADIUS}
      fill={payload.quantityAssumed ? 'var(--background)' : colour}
      stroke={colour}
      strokeWidth={2}
      className="cursor-pointer outline-none focus-visible:stroke-[var(--ring)]"
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onToggle();
        }
      }}
    />
  );

// One dot per comparable purchase, over time, coloured by store (Recharts).
// A dot whose quantity the legacy migration assumed is hollow. The typical
// (median) price is a dashed line. Tapping a dot names its price, store and
// date below.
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

  const data: ChartPoint[] = series.map((p) => ({
    ...p,
    day: dayNumber(p.date),
  }));
  const prices = series.map((p) => p.unitPriceEur);
  const ticks = priceTicks(Math.min(...prices), Math.max(...prices));
  const days = data.map((p) => p.day);
  const firstDay = Math.min(...days);
  const lastDay = Math.max(...days);
  // A single day is drawn in the middle.
  const dayDomain =
    firstDay === lastDay ? [firstDay - 1, lastDay + 1] : [firstDay, lastDay];
  const dateOfDay = new Map(data.map((p) => [p.day, p.date]));

  const selected = series.find((p) => p.purchaseId === selectedId);
  const pointLabel = (point: PricePoint) =>
    t('chart.point', {
      price: formatUnitPrice(point.unitPriceEur, unit),
      store: storeName(point),
      date: formatDate(point.date),
    });
  const hasAssumed = series.some((p) => p.quantityAssumed);
  const hasNoStore = series.some((p) => !p.storeId);
  const toggle = (id: string) => setSelectedId(id === selectedId ? null : id);

  return (
    <figure className="flex flex-col gap-2">
      <div role="group" aria-label={t('chart.label')}>
        <ScatterChart
          width={WIDTH}
          height={HEIGHT}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          style={{ width: '100%', height: 'auto', maxWidth: '100%' }}
          accessibilityLayer={false}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            type="number"
            dataKey="day"
            domain={dayDomain}
            ticks={firstDay === lastDay ? [firstDay] : [firstDay, lastDay]}
            tickFormatter={(day: number) => formatDate(dateOfDay.get(day))}
            padding={{ left: DOT_RADIUS + 4, right: DOT_RADIUS + 4 }}
            tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="number"
            dataKey="unitPriceEur"
            domain={[ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1]}
            ticks={ticks}
            tickFormatter={formatAmount}
            width={40}
            tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine
            y={typicalUnitPriceEur}
            stroke="var(--foreground)"
            strokeDasharray="4 3"
            strokeOpacity={0.5}
          />
          <Scatter
            data={data}
            isAnimationActive={false}
            shape={(props: {
              cx?: number;
              cy?: number;
              payload?: ChartPoint;
            }) => (
              <Dot
                cx={props.cx}
                cy={props.cy}
                payload={props.payload}
                colour={
                  props.payload ? colourOf(props.payload) : NO_STORE_COLOUR
                }
                label={props.payload ? pointLabel(props.payload) : ''}
                selected={props.payload?.purchaseId === selectedId}
                onToggle={() => {
                  if (props.payload) toggle(props.payload.purchaseId);
                }}
              />
            )}
          />
        </ScatterChart>
      </div>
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
