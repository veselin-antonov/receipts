import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from '@/components/auth/AuthContext';
import { PrivateRoute } from '@/components/auth/PrivateRoute';
import type { Page, Purchase } from '@/lib/types';
import { PHONE_QUERY } from '@/lib/useMediaQuery';
import { Purchases } from '@/pages/Purchases';
import { authStatus } from '@/test/handlers';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const purchase = (id: string, overrides: Partial<Purchase> = {}): Purchase => ({
  id,
  product: { id: `x${id}`, name: `Продукт ${id}`, iconID: null },
  priceEur: 1.85,
  date: '2026-10-02',
  store: { id: 's', name: 'Lidl', iconID: 'lidl' },
  discountAmountEur: 0,
  quantity: 1,
  quantityUnit: 'PIECE',
  quantityAssumed: false,
  ...overrides,
});

const page = (contents: Purchase[], pageId = 0, totalPages = 1) =>
  ({ contents, pageId, totalPages }) satisfies Page<Purchase>;

// Answers GET /purchases with `respond`, and records each request's query.
const purchasesApi = (respond: (url: URL) => Response) => {
  const queries: URLSearchParams[] = [];
  server.use(
    http.get('/api/purchases', ({ request }) => {
      const url = new URL(request.url);
      queries.push(url.searchParams);
      return respond(url);
    })
  );
  return queries;
};

// The page as App mounts it: behind PrivateRoute, signed in.
const renderPurchases = () => {
  server.use(authStatus());
  return renderWithClient(
    <AuthProvider>
      <MemoryRouter initialEntries={['/purchases']}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route element={<PrivateRoute />}>
            <Route path="/purchases" element={<Purchases />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
};

describe('Purchases', () => {
  it('shows a fixed Bulgarian error, not the server detail, when loading fails', async () => {
    purchasesApi(() =>
      HttpResponse.json(
        { status: 500, detail: 'Mongo timeout while loading purchases' },
        { status: 500 }
      )
    );

    renderPurchases();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Неуспешно зареждане на покупките');
    expect(alert).toHaveTextContent('Моля, опитайте отново по-късно.');
    expect(alert).not.toHaveTextContent('Mongo timeout');
    expect(
      screen.queryByText('Няма намерени покупки.')
    ).not.toBeInTheDocument();
  });

  it('surfaces a malformed JSON response as an error', async () => {
    purchasesApi(
      () =>
        new HttpResponse('{"contents": [', {
          headers: { 'Content-Type': 'application/json' },
        })
    );

    renderPurchases();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Неуспешно зареждане на покупките');
    expect(alert).not.toHaveTextContent('Invalid JSON');
  });

  it('sends the user to the login page when the session has expired', async () => {
    purchasesApi(() => new HttpResponse(null, { status: 401 }));

    renderPurchases();

    expect(
      await screen.findByRole('heading', { name: 'Login page' })
    ).toBeInTheDocument();
  });

  it("renders the API's EUR numbers and ISO dates for display", async () => {
    purchasesApi(() =>
      HttpResponse.json(
        page([
          purchase('p1', {
            product: { id: 'x', name: 'Мляко', iconID: null },
            // 12.65 BGN, converted by the API and deliberately unrounded
            priceEur: 6.467842297132164,
            date: '2025-10-27',
            store: { id: 's', name: 'Billa', iconID: 'billa' },
            discountAmountEur: 0.5,
          }),
        ])
      )
    );

    renderPurchases();

    expect(
      await screen.findByText((text) => text.replace(/\s/g, ' ') === '6,47 €')
    ).toBeInTheDocument();
    expect(screen.getByText('27.10.2025')).toBeInTheDocument();
    expect(screen.queryByText(/лв/)).not.toBeInTheDocument();
  });

  it('shows the quantity, and marks one the migration assumed', async () => {
    purchasesApi(() =>
      HttpResponse.json(
        page([
          purchase('1', { quantity: 0.742, quantityUnit: 'KILOGRAM' }),
          purchase('2', {
            quantity: 1,
            quantityUnit: 'KILOGRAM',
            quantityAssumed: true,
          }),
          purchase('3', { quantity: null, quantityUnit: null }),
        ])
      )
    );

    renderPurchases();

    expect(await screen.findByText('0,742 кг')).toBeInTheDocument();
    const assumed = screen.getByText('≈ 1 кг');
    expect(assumed).toHaveAttribute('title', expect.stringContaining('стара'));
  });

  it('searches with the typed text once typing stops, from the first page', async () => {
    const user = userEvent.setup();
    const queries = purchasesApi((url) =>
      HttpResponse.json(
        url.searchParams.get('searchQuery')
          ? page([purchase('found')])
          : page([purchase('1')], 0, 3)
      )
    );

    renderPurchases();
    await screen.findByText('Продукт 1');
    await user.type(screen.getByRole('searchbox'), 'milk & coffee');

    expect(
      await screen.findByText('Продукт found', {}, { timeout: 2000 })
    ).toBeInTheDocument();
    // One request for the empty search, one once typing stopped
    expect(queries.map((q) => q.toString())).toEqual([
      'pageNumber=0&pageSize=10',
      'pageNumber=0&pageSize=10&searchQuery=milk+%26+coffee',
    ]);
  });

  it('loads the page picked in the page selector', async () => {
    const user = userEvent.setup();
    const queries = purchasesApi((url) => {
      const pageNumber = Number(url.searchParams.get('pageNumber'));
      return HttpResponse.json(
        page([purchase(`on page ${pageNumber + 1}`)], pageNumber, 3)
      );
    });

    renderPurchases();
    await screen.findByText('Продукт on page 1');
    await user.click(screen.getByText('2'));

    expect(await screen.findByText('Продукт on page 2')).toBeInTheDocument();
    await waitFor(() => expect(queries.at(-1)?.get('pageNumber')).toBe('1'));
  });

  it('shows the spinner, not the previous page, while the next page loads', async () => {
    const user = userEvent.setup();
    let releasePageTwo = () => {};
    server.use(
      http.get('/api/purchases', async ({ request }) => {
        const pageNumber = Number(
          new URL(request.url).searchParams.get('pageNumber')
        );
        if (pageNumber === 1) {
          await new Promise<void>((resolve) => {
            releasePageTwo = resolve;
          });
        }
        return HttpResponse.json(
          page([purchase(`on page ${pageNumber + 1}`)], pageNumber, 3)
        );
      })
    );

    renderPurchases();
    await screen.findByText('Продукт on page 1');
    await user.click(screen.getByText('2'));

    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Продукт on page 1')).not.toBeInTheDocument();
    releasePageTwo();
    expect(await screen.findByText('Продукт on page 2')).toBeInTheDocument();
  });

  describe('on a phone', () => {
    // A window narrower than the md breakpoint: only the phone query matches.
    const stubPhoneWindow = () =>
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === PHONE_QUERY,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));

    afterEach(() => vi.unstubAllGlobals());

    it('lists each purchase as lines, not a six-column table', async () => {
      stubPhoneWindow();
      purchasesApi(() =>
        HttpResponse.json(
          page([
            purchase('1', {
              priceEur: 2.49,
              quantity: 0.742,
              quantityUnit: 'KILOGRAM',
              discountAmountEur: 0.3,
              date: '2025-10-27',
            }),
          ])
        )
      );

      renderPurchases();

      const list = await screen.findByRole('list', { name: 'Покупки' });
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      const item = within(list).getByRole('listitem');
      expect(item).toHaveTextContent('Продукт 1');
      expect(item).toHaveTextContent('Lidl');
      expect(item).toHaveTextContent('27.10.2025');
      expect(item).toHaveTextContent('0,742 кг');
      expect(item).toHaveTextContent('Намаление');
      expect(
        within(item).getByText((text) => text.replace(/\s/g, ' ') === '2,49 €')
      ).toBeInTheDocument();
    });

    it('says when there are no purchases', async () => {
      stubPhoneWindow();
      purchasesApi(() => HttpResponse.json(page([], 0, 0)));

      renderPurchases();

      expect(
        await screen.findByText('Няма намерени покупки.')
      ).toBeInTheDocument();
    });
  });
});
