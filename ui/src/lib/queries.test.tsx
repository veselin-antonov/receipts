import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { useCreatePurchase, useProducts, useStores } from '@/lib/queries';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

// Reads products and stores as the purchase form does, and saves a purchase.
const PurchaseForm = () => {
  const products = useProducts();
  const stores = useStores();
  const createPurchase = useCreatePurchase();
  return (
    <>
      <p>
        {products.data?.length ?? 0} products, {stores.data?.length ?? 0} stores
      </p>
      <button
        onClick={() =>
          createPurchase.mutate({
            productName: 'Мляко',
            storeName: 'Lidl',
            price: 1.85,
            quantity: 1,
            quantityUnit: 'PIECE',
            date: '2026-12-17',
          })
        }
      >
        Save
      </button>
    </>
  );
};

describe('useCreatePurchase', () => {
  it('refetches products and stores after saving, since it can create them', async () => {
    const products = [{ id: 'p1', name: 'Хляб', iconID: null }];
    const stores = [{ id: 's1', name: 'Billa', iconID: 'billa' }];
    let productRequests = 0;
    let storeRequests = 0;
    server.use(
      http.get('/api/products', () => {
        productRequests += 1;
        return HttpResponse.json(products);
      }),
      http.get('/api/stores', () => {
        storeRequests += 1;
        return HttpResponse.json(stores);
      }),
      http.post('/api/purchases', () => {
        products.push({ id: 'p2', name: 'Мляко', iconID: null });
        stores.push({ id: 's2', name: 'Lidl', iconID: 'lidl' });
        return HttpResponse.json({ id: 'new' }, { status: 201 });
      })
    );
    const user = userEvent.setup();

    renderWithClient(<PurchaseForm />);
    await screen.findByText('1 products, 1 stores');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('2 products, 2 stores')).toBeInTheDocument();
    await waitFor(() => {
      expect(productRequests).toBe(2);
      expect(storeRequests).toBe(2);
    });
  });
});
