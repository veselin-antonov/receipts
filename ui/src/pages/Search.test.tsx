import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/components/auth/AuthContext';
import { PrivateRoute } from '@/components/auth/PrivateRoute';
import type { ProductSearchResult } from '@/lib/types';
import { ProductPage } from '@/pages/ProductPage';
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
const searchApi = (respond: (q: string) => Response | Promise<Response>) => {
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

// The current URL, for tests that check what the page keeps in it.
const CurrentUrl = () => {
  const { pathname, search } = useLocation();
  return <output aria-label="URL">{pathname + search}</output>;
};

// The page as App mounts it: behind PrivateRoute, signed in.
const renderSearch = (path = '/search') => {
  server.use(authStatus());
  return renderWithClient(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <CurrentUrl />
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route element={<PrivateRoute />}>
            <Route path="/search" element={<Search />} />
            <Route path="/products/:id" element={<ProductPage />} />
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

  it('sends one request for a quickly typed word, and none for a cleared box', async () => {
    const queries = searchApi(() => HttpResponse.json([milk]));
    const user = userEvent.setup();
    renderSearch();
    const input = await screen.findByRole('searchbox', {
      name: 'Търсене на продукт',
    });

    await user.type(input, 'мляко');
    await screen.findByRole('link', { name: /Прясно мляко/ });
    expect(queries).toEqual(['мляко']);

    await user.clear(input);
    expect(
      await screen.findByText(/Започнете да пишете име на продукт/)
    ).toBeInTheDocument();
    expect(queries).toEqual(['мляко']);
  });

  it('does not say "no matches" while the next search loads', async () => {
    const queries = searchApi(async (q) => {
      if (q === 'xyz') return HttpResponse.json([]);
      await delay(100);
      return HttpResponse.json([milk]);
    });
    const user = userEvent.setup();
    renderSearch();
    const input = await screen.findByRole('searchbox', {
      name: 'Търсене на продукт',
    });
    await user.type(input, 'xyz');
    await screen.findByText('Няма намерени продукти.');

    await user.clear(input);
    await user.type(input, 'мляко');

    // The debounce has passed and the request is out, so the previous
    // search's empty result is the placeholder: it must not be shown as the
    // answer for the new text.
    await waitFor(() => expect(queries).toContain('мляко'));
    expect(
      screen.queryByText('Няма намерени продукти.')
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: /Прясно мляко/ })
    ).toBeInTheDocument();
  });

  it('dims the previous results and makes them untappable while the next search loads', async () => {
    searchApi(async (q) => {
      if (q === 'мляко') return HttpResponse.json([milk, yoghurt]);
      await delay(100);
      return HttpResponse.json([yoghurt]);
    });
    const user = userEvent.setup();
    renderSearch();
    const input = await screen.findByRole('searchbox', {
      name: 'Търсене на продукт',
    });
    await user.type(input, 'мляко');
    const results = await screen.findByRole('list', { name: 'Резултати' });
    expect(results).not.toHaveAttribute('inert');

    await user.type(input, ' кисело');

    await waitFor(() => expect(results).toHaveAttribute('inert'));
    expect(results).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(results).not.toHaveAttribute('inert'));
    expect(within(results).getAllByRole('link')).toHaveLength(1);
  });

  it('keeps the search text in the URL and opens it from there', async () => {
    searchApi(() => HttpResponse.json([milk]));
    const user = userEvent.setup();
    renderSearch('/search?q=%D0%BC%D0%BB%D1%8F%D0%BA%D0%BE');

    expect(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' })
    ).toHaveValue('мляко');
    expect(
      await screen.findByRole('link', { name: /Прясно мляко/ })
    ).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox'), ' прясно');
    expect(screen.getByRole('status', { name: 'URL' })).toHaveTextContent(
      '/search?q=' + encodeURIComponent('мляко прясно').replace(/%20/g, '+')
    );
  });

  it('goes back to the same search from a product', async () => {
    searchApi(() => HttpResponse.json([milk]));
    server.use(
      http.get('/api/products/p1/prices', () =>
        HttpResponse.json({
          product: { id: 'p1', name: 'Прясно мляко', iconID: null },
          unit: null,
          stats: null,
          stores: [],
          series: [],
          purchases: [],
        })
      )
    );
    const user = userEvent.setup();
    renderSearch();
    await user.type(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' }),
      'мляко'
    );
    await user.click(await screen.findByRole('link', { name: /Прясно мляко/ }));
    await user.click(
      await screen.findByRole('link', { name: /Към търсенето/ })
    );

    expect(
      await screen.findByRole('searchbox', { name: 'Търсене на продукт' })
    ).toHaveValue('мляко');
    expect(
      await screen.findByRole('link', { name: /Прясно мляко/ })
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

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Неуспешно търсене');
    expect(alert).toHaveTextContent('Опитайте отново след малко.');
    // The server's detail is English and meant for debugging.
    expect(alert).not.toHaveTextContent('Search is down');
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
