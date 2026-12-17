import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/components/auth/AuthContext';
import { PrivateRoute } from '@/components/auth/PrivateRoute';
import type { ProductSearchResult } from '@/lib/types';
import { Product } from '@/pages/Product';
import { Search } from '@/pages/Search';
import { authStatus } from '@/test/handlers';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const milk: ProductSearchResult = {
  id: 'p1',
  name: 'Прясно мляко',
  iconID: null,
  relevance: 1,
  purchaseCount: 3,
  lastPurchase: {
    priceEur: 1.894,
    date: '2026-10-20',
    store: { id: 's1', name: 'Kaufland', iconID: 'kaufland' },
  },
};

const yoghurt: ProductSearchResult = {
  id: 'p2',
  name: 'Кисело мляко',
  iconID: null,
  relevance: 0.9,
  purchaseCount: 0,
  lastPurchase: null,
};

// Answers GET /products/search with `respond`, and records each `q` sent.
const searchApi = (respond: (q: string) => Response) => {
  const queries: string[] = [];
  server.use(
    http.get('/api/products/search', ({ request }) => {
      const q = new URL(request.url).searchParams.get('q') ?? '';
      queries.push(q);
      return respond(q);
    })
  );
  return queries;
};

// The page as App mounts it: behind PrivateRoute, signed in.
const renderSearch = () => {
  server.use(authStatus());
  return renderWithClient(
    <AuthProvider>
      <MemoryRouter initialEntries={['/search']}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route element={<PrivateRoute />}>
            <Route path="/search" element={<Search />} />
            <Route path="/products/:id" element={<Product />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
};

describe('Search', () => {
  it('focuses the search box and sends nothing until the user types', async () => {
    const queries = searchApi(() => HttpResponse.json([]));

    renderSearch();

    const input = await screen.findByRole('searchbox', {
      name: 'Търсене на продукт',
    });
    expect(input).toHaveFocus();
    expect(
      screen.getByText(/Започнете да пишете име на продукт/)
    ).toBeInTheDocument();
    expect(queries).toEqual([]);
  });

  it('shows matching products as the user types, with last price, store and date', async () => {
    const queries = searchApi((q) =>
      HttpResponse.json(q.startsWith('мля') ? [milk, yoghurt] : [])
    );
    const user = userEvent.setup();
    renderSearch();

    await user.type(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' }),
      'мляко'
    );

    const results = await screen.findByRole('list', { name: 'Резултати' });
    const [milkRow, yoghurtRow] = within(results).getAllByRole('link');
    expect(milkRow).toHaveTextContent('Прясно мляко');
    expect(milkRow).toHaveTextContent('Kaufland');
    expect(milkRow).toHaveTextContent('20.10.2026');
    // Rounded for display only; the api sends the full-precision amount.
    expect(milkRow).toHaveTextContent(/1,89\s€/);
    expect(yoghurtRow).toHaveTextContent('Кисело мляко');
    expect(yoghurtRow).toHaveTextContent('Не сте го купували');
    expect(queries.at(-1)).toBe('мляко');
  });

  it('says so when nothing matches', async () => {
    searchApi(() => HttpResponse.json([]));
    const user = userEvent.setup();
    renderSearch();

    await user.type(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' }),
      'xyz'
    );

    expect(
      await screen.findByText('Няма намерени продукти.')
    ).toBeInTheDocument();
  });

  it('shows the error when the search fails', async () => {
    searchApi(() =>
      HttpResponse.json(
        { detail: 'Search is down', error: 'INTERNAL' },
        { status: 500 }
      )
    );
    const user = userEvent.setup();
    renderSearch();

    await user.type(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' }),
      'мляко'
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Search is down'
    );
  });

  it('opens the product page when a result is tapped', async () => {
    searchApi(() => HttpResponse.json([milk]));
    const user = userEvent.setup();
    renderSearch();

    await user.type(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' }),
      'мляко'
    );
    await user.click(await screen.findByRole('link', { name: /Прясно мляко/ }));

    expect(
      await screen.findByRole('heading', { name: 'Прясно мляко' })
    ).toBeInTheDocument();
  });
});
