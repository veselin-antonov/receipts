import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import type { ProductPrices, Store } from '@/lib/types';
import { ProductPage } from '@/pages/ProductPage';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

// Intl separates the amount and the sign with a narrow no-break space.
const text = (element: HTMLElement) =>
  (element.textContent ?? '').replace(/[\u00a0\u202f]/g, ' ');

const lidl: Store = { id: 's1', name: 'Lidl', iconID: 'lidl' };
const billa: Store = { id: 's2', name: 'Billa', iconID: 'billa' };

// The example of GET /products/{id}/prices in docs/API_CONTRACTS.md, plus a
// legacy purchase without a quantity.
const bananas: ProductPrices = {
  product: { id: 'p1', name: 'Банани', iconID: null },
  unit: 'KILOGRAM',
  stats: {
    count: 3,
    assumedCount: 1,
    typicalUnitPriceEur: 2.49,
    lowest: {
      purchaseId: 'u2',
      unitPriceEur: 2.4,
      store: lidl,
      date: '2026-03-01',
    },
    last: {
      purchaseId: 'u3',
      unitPriceEur: 2.49,
      store: lidl,
      date: '2026-10-01',
    },
    usualStore: lidl,
  },
  stores: [
    {
      store: lidl,
      count: 2,
      typicalUnitPriceEur: 2.445,
      lowestUnitPriceEur: 2.4,
      last: {
        purchaseId: 'u3',
        unitPriceEur: 2.49,
        store: lidl,
        date: '2026-10-01',
      },
    },
    {
      store: billa,
      count: 1,
      typicalUnitPriceEur: 2.59,
      lowestUnitPriceEur: 2.59,
      last: {
        purchaseId: 'u1',
        unitPriceEur: 2.59,
        store: billa,
        date: '2025-05-01',
      },
    },
  ],
  series: [
    {
      purchaseId: 'u1',
      date: '2025-05-01',
      unitPriceEur: 2.59,
      storeId: 's2',
      quantityAssumed: true,
    },
    {
      purchaseId: 'u2',
      date: '2026-03-01',
      unitPriceEur: 2.4,
      storeId: 's1',
      quantityAssumed: false,
    },
    {
      purchaseId: 'u3',
      date: '2026-10-01',
      unitPriceEur: 2.49,
      storeId: 's1',
      quantityAssumed: false,
    },
  ],
  purchases: [
    {
      id: 'u3',
      date: '2026-10-01',
      store: lidl,
      priceEur: 3.087,
      discountAmountEur: 0,
      quantity: 1.24,
      quantityUnit: 'KILOGRAM',
      quantityAssumed: false,
      unitPriceEur: 2.49,
      unit: 'KILOGRAM',
      comparable: true,
    },
    {
      id: 'u2',
      date: '2026-03-01',
      store: lidl,
      priceEur: 2.4,
      discountAmountEur: 0.3,
      quantity: 1000,
      quantityUnit: 'GRAM',
      quantityAssumed: false,
      unitPriceEur: 2.4,
      unit: 'KILOGRAM',
      comparable: true,
    },
    {
      id: 'u0',
      date: '2025-06-01',
      store: billa,
      priceEur: 1.99,
      discountAmountEur: 0,
      quantity: null,
      quantityUnit: null,
      quantityAssumed: false,
      unitPriceEur: null,
      unit: null,
      comparable: false,
    },
    {
      id: 'u1',
      date: '2025-05-01',
      store: billa,
      priceEur: 2.59,
      discountAmountEur: 0,
      quantity: 1,
      quantityUnit: 'KILOGRAM',
      quantityAssumed: true,
      unitPriceEur: 2.59,
      unit: 'KILOGRAM',
      comparable: true,
    },
  ],
};

const neverBought: ProductPrices = {
  product: { id: 'p2', name: 'Кисело мляко', iconID: null },
  unit: null,
  stats: null,
  stores: [],
  series: [],
  purchases: [],
};

// Answers GET /products/{id}/prices with `respond`, and records each id.
const pricesApi = (respond: (id: string) => Response) => {
  const ids: string[] = [];
  server.use(
    http.get('/api/products/:id/prices', ({ params }) => {
      const id = String(params.id);
      ids.push(id);
      return respond(id);
    })
  );
  return ids;
};

// Opened as a new tab or a shared link would open it: no router state.
const renderProduct = (path = '/products/p1') =>
  renderWithClient(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/products/:id" element={<ProductPage />} />
      </Routes>
    </MemoryRouter>
  );

describe('ProductPage', () => {
  it('loads the product by the id in the URL', async () => {
    const ids = pricesApi(() => HttpResponse.json(bananas));
    renderProduct();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Банани' })
    ).toBeInTheDocument();
    expect(ids).toEqual(['p1']);
  });

  it('leads with the verdict, in unit prices', async () => {
    pricesApi(() => HttpResponse.json(bananas));
    renderProduct();

    const verdict = await screen.findByRole('region', {
      name: 'Оценка на цената',
    });
    const all = text(verdict);
    expect(all).toContain('Обичайна цена2,49 € / кг');
    expect(all).toContain('От 3 покупки');
    expect(all).toContain('Най-ниска2,40 € / кгLidl01.03.2026');
    expect(all).toContain('Последна2,49 € / кгLidl01.10.2026');
    expect(all).toContain('Обикновено отLidl');
    expect(
      within(verdict)
        .getAllByRole('listitem')
        .map((item) => text(item))
    ).toEqual(['Lidl2,45 € / кг', 'Billa2,59 € / кг']);
    expect(all).toContain(
      '1 от 3 цени приема количество 1: стара покупка без записано количество.'
    );
    expect(all).not.toContain('Цена за брой');

    // The verdict comes before the history.
    const graph = screen.getByRole('group', {
      name: 'Графика на цената за единица във времето',
    });
    expect(
      verdict.compareDocumentPosition(graph) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('draws a dot per comparable purchase and names the one tapped', async () => {
    pricesApi(() => HttpResponse.json(bananas));
    const user = userEvent.setup();
    renderProduct();

    const graph = await screen.findByRole('group', {
      name: 'Графика на цената за единица във времето',
    });
    const dots = within(graph).getAllByRole('button');
    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual(
      [
        '2,59 € / кг, Billa, 01.05.2025',
        '2,40 € / кг, Lidl, 01.03.2026',
        '2,49 € / кг, Lidl, 01.10.2026',
      ].map((label) => label.replace(' €', '\u00a0€'))
    );
    // The assumed-quantity dot is hollow; the others are filled with their
    // store's colour.
    expect(dots[0]).toHaveAttribute('fill', 'var(--background)');
    expect(dots[0]).toHaveAttribute('stroke', 'var(--chart-2)');
    expect(dots[1]).toHaveAttribute('fill', 'var(--chart-1)');
    expect(screen.getByText('Прието количество')).toBeInTheDocument();

    await user.click(dots[1]!);
    // Recharts draws the dots again, so look them up again.
    expect(within(graph).getAllByRole('button')[1]).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(
      screen.getByText((_, element) =>
        element?.tagName === 'P' && element.getAttribute('aria-live')
          ? text(element as HTMLElement) === '2,40 € / кг, Lidl, 01.03.2026'
          : false
      )
    ).toBeInTheDocument();
  });

  it('lists every purchase newest first, marking those left out', async () => {
    pricesApi(() => HttpResponse.json(bananas));
    renderProduct();

    const list = await screen.findByRole('list', { name: 'Покупки' });
    const rows = within(list)
      .getAllByRole('listitem')
      .map((row) => text(row));
    expect(rows).toEqual([
      'Lidl01.10.20262,49 € / кг3,09 € · 1,24 кг',
      'Lidl01.03.20262,40 € / кг2,40 € · 1000 гнамаление 0,30 €',
      'Billa01.06.20251,99 €Не е включена в оценката',
      'Billa01.05.20252,59 € / кг2,59 € · ≈ 1 кг',
    ]);
  });

  it('says the price is per piece for packaged goods', async () => {
    pricesApi(() =>
      HttpResponse.json({
        ...bananas,
        unit: 'PIECE',
      } satisfies ProductPrices)
    );
    renderProduct();

    const verdict = await screen.findByRole('region', {
      name: 'Оценка на цената',
    });
    expect(text(verdict)).toContain('2,49 € / бр.');
    expect(text(verdict)).toContain(
      'Цена за брой (опаковка), независимо от размера ѝ.'
    );
  });

  it('shows the name and no verdict for a product never bought', async () => {
    pricesApi(() => HttpResponse.json(neverBought));
    renderProduct('/products/p2');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Кисело мляко' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Още не сте купували този продукт.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('lists purchases without a verdict when none has a quantity', async () => {
    pricesApi(() =>
      HttpResponse.json({
        ...neverBought,
        purchases: bananas.purchases.filter((p) => !p.comparable),
      } satisfies ProductPrices)
    );
    renderProduct('/products/p2');

    expect(
      await screen.findByText(/нямат записано количество/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'Покупки' })).getAllByRole(
        'listitem'
      )
    ).toHaveLength(1);
  });

  it('shows not found for an unknown id', async () => {
    pricesApi(() => new HttpResponse(null, { status: 404 }));
    renderProduct('/products/nope');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Продуктът не беше намерен.',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('says what failed when the prices cannot be loaded', async () => {
    pricesApi(() =>
      HttpResponse.json(
        { detail: 'Mongo is down', error: 'INTERNAL' },
        { status: 500 }
      )
    );
    renderProduct();

    expect(
      await screen.findByText('Неуспешно зареждане на цените')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Моля, опитайте отново по-късно.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/Mongo/)).not.toBeInTheDocument();
  });
});
