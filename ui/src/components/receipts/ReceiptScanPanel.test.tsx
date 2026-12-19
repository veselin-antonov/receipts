import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ReceiptScanPanel from '@/components/receipts/ReceiptScanPanel';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const scanResponse = {
  storeSuggestion: {
    rawStoreName: 'BILLA',
    storeSuggestion: { id: 'store-1', name: 'BILLA', iconID: 'billa' },
  },
  rawStoreName: 'BILLA',
  purchaseDate: '2026-06-08',
  purchases: [
    {
      rawProductName: 'MILK 1L',
      productSuggestions: [
        { id: 'product-1', name: 'Milk 1L', iconID: 'milk' },
      ],
      price: 2.49,
      quantity: 1,
      quantityUnit: 'PIECE',
      discountAmount: 0,
    },
    {
      rawProductName: 'UNKNOWN COFFEE',
      productSuggestions: [],
      price: 8.99,
      quantity: 1,
      quantityUnit: 'PIECE',
      discountAmount: 0,
    },
  ],
};

const createdPurchases = [{ id: 'purchase-1' }];

// What the panel sent: each scan request, and each submit request's body.
let scanRequests: Request[] = [];
let submittedBodies: { purchases: Record<string, unknown>[] }[] = [];

beforeEach(() => {
  scanRequests = [];
  submittedBodies = [];
  server.use(
    http.get('/api/products', () =>
      HttpResponse.json([
        { id: 'product-1', name: 'Milk 1L', iconID: 'milk' },
        { id: 'product-2', name: 'Coffee Beans', iconID: 'coffee' },
      ])
    ),
    http.post('/api/receipts/scan', ({ request }) => {
      scanRequests.push(request);
      return HttpResponse.json(scanResponse);
    }),
    http.post('/api/receipts/submit', async ({ request }) => {
      submittedBodies.push(
        (await request.json()) as (typeof submittedBodies)[number]
      );
      return HttpResponse.json(createdPurchases);
    })
  );
});

const submittedPurchases = () => submittedBodies[0]?.purchases;

describe('ReceiptScanPanel', () => {
  it('uploads a receipt image and renders parsed purchases for review', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);

    const file = new File(['receipt image'], 'receipt.jpg', {
      type: 'image/jpeg',
    });
    await user.upload(screen.getByLabelText(/качете касова бележка/i), file);
    await user.click(screen.getByRole('button', { name: /сканирай/i }));

    expect(await screen.findByText('MILK 1L')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Milk 1L')).toBeInTheDocument();
    expect(screen.getByDisplayValue('UNKNOWN COFFEE')).toBeInTheDocument();
    expect(screen.getAllByDisplayValue('BILLA')).toHaveLength(2);
    expect(screen.getByDisplayValue('2.49')).toBeInTheDocument();
    expect(screen.getByText(/разпознати: 1/i)).toBeInTheDocument();
    expect(screen.getByText(/нови: 1/i)).toBeInTheDocument();

    expect(scanRequests).toHaveLength(1);
    const scanRequest = scanRequests[0]!;
    expect(scanRequest.credentials).toBe('same-origin');
    const uploaded = (await scanRequest.formData()).get('file');
    // The test environment's fetch keeps the file's bytes and type, not its name.
    expect(typeof uploaded).not.toBe('string');
    expect(await (uploaded as Blob).text()).toBe('receipt image');
    expect((uploaded as Blob).type).toBe('image/jpeg');
  });

  it('submits reviewed parsed purchases and notifies the parent', async () => {
    const user = userEvent.setup();
    const onPurchasesCreated = vi.fn();
    renderWithClient(
      <ReceiptScanPanel onPurchasesCreated={onPurchasesCreated} />
    );

    await user.upload(
      screen.getByLabelText(/качете касова бележка/i),
      new File(['receipt image'], 'receipt.jpg', { type: 'image/jpeg' })
    );
    await user.click(screen.getByRole('button', { name: /сканирай/i }));
    await screen.findByText('MILK 1L');

    await user.clear(screen.getByLabelText(/продукт за ред 1/i));
    await user.type(screen.getByLabelText(/продукт за ред 1/i), 'Edited Milk');
    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    await waitFor(() => expect(onPurchasesCreated).toHaveBeenCalledTimes(1));

    expect(submittedBodies).toHaveLength(1);
    expect(submittedBodies[0]).toEqual({
      purchases: [
        {
          productId: null,
          productName: 'Edited Milk',
          storeId: 'store-1',
          storeName: 'BILLA',
          price: 2.49,
          date: '2026-06-08',
          quantity: 1,
          quantityUnit: 'PIECE',
          discountAmount: 0,
        },
        {
          productId: null,
          productName: 'UNKNOWN COFFEE',
          storeId: 'store-1',
          storeName: 'BILLA',
          price: 8.99,
          date: '2026-06-08',
          quantity: 1,
          quantityUnit: 'PIECE',
          discountAmount: 0,
        },
      ],
    });
  });

  it('lets users manually match an unmatched parsed product with autocomplete', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);

    await user.upload(
      screen.getByLabelText(/качете касова бележка/i),
      new File(['receipt image'], 'receipt.jpg', { type: 'image/jpeg' })
    );
    await user.click(screen.getByRole('button', { name: /сканирай/i }));
    await screen.findByText('UNKNOWN COFFEE');

    const unmatchedProductInput = screen.getByLabelText(/продукт за ред 2/i);
    await user.clear(unmatchedProductInput);
    await user.type(unmatchedProductInput, 'Coffee');
    await user.click(await screen.findByText('Coffee Beans'));

    expect(screen.getByText(/разпознати: 2/i)).toBeInTheDocument();
    expect(screen.getByText(/нови: 0/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    await waitFor(() => expect(submittedPurchases()).toBeDefined());
    expect(submittedPurchases()?.[1]).toMatchObject({
      productId: 'product-2',
      productName: 'Coffee Beans',
    });
  });
});

describe('ReceiptScanPanel review safety', () => {
  const scan = async (user: UserEvent) => {
    await user.upload(
      screen.getByLabelText(/качете касова бележка/i),
      new File(['receipt image'], 'receipt.jpg', { type: 'image/jpeg' })
    );
    await user.click(screen.getByRole('button', { name: /сканирай/i }));
  };

  it('drops the previous receipt when a rescan fails', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);
    expect(await screen.findByText('MILK 1L')).toBeInTheDocument();

    server.use(
      http.post(
        '/api/receipts/scan',
        () => new HttpResponse(null, { status: 500 })
      )
    );
    await scan(user);

    expect(
      await screen.findByText(/сканирането не беше успешно/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('MILK 1L')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /запази покупките/i })
    ).not.toBeInTheDocument();
  });

  it("shows the error code's text, not the server detail, when a scan fails", async () => {
    server.use(
      http.post('/api/receipts/scan', () =>
        HttpResponse.json(
          {
            status: 422,
            detail: 'Unsupported file type: text/plain',
            error: 'RECEIPT_PARSING_ERROR',
          },
          { status: 422 }
        )
      )
    );
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);

    expect(
      await screen.findByText(/касовата бележка не можа да бъде разчетена/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/unsupported file type/i)
    ).not.toBeInTheDocument();
  });

  it("shows the screen's own text, not the server detail, when a submit fails", async () => {
    server.use(
      http.post('/api/receipts/submit', () =>
        HttpResponse.json(
          { status: 500, detail: 'Write concern timeout' },
          { status: 500 }
        )
      )
    );
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);
    await screen.findByText('MILK 1L');

    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    expect(
      await screen.findByText('Покупките не бяха запазени. Опитайте отново.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/write concern/i)).not.toBeInTheDocument();
  });

  it('submits a comma decimal as a number', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);
    await screen.findByText('MILK 1L');

    await user.clear(screen.getByLabelText(/цена за ред 1/i));
    await user.type(screen.getByLabelText(/цена за ред 1/i), '2,79');
    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    await waitFor(() => expect(submittedPurchases()).toBeDefined());
    expect(submittedPurchases()?.[0]?.price).toBe(2.79);
  });

  it('refuses to submit an amount it cannot read', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);
    await screen.findByText('MILK 1L');

    await user.clear(screen.getByLabelText(/цена за ред 1/i));
    await user.type(screen.getByLabelText(/цена за ред 1/i), 'abc');
    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    expect(
      await screen.findByText(/невалидна сума в някой от редовете/i)
    ).toBeInTheDocument();
    expect(submittedPurchases()).toBeUndefined();
  });

  it('shows the scanned quantity and unit and submits the corrected ones', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);
    await screen.findByText('MILK 1L');

    expect(screen.getByLabelText(/количество за ред 1/i)).toHaveValue('1');
    expect(screen.getByLabelText(/мярка за ред 1/i)).toHaveValue('PIECE');

    await user.clear(screen.getByLabelText(/количество за ред 2/i));
    await user.type(screen.getByLabelText(/количество за ред 2/i), '0,742');
    await user.selectOptions(
      screen.getByLabelText(/мярка за ред 2/i),
      'KILOGRAM'
    );
    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    await waitFor(() => expect(submittedPurchases()).toBeDefined());
    expect(submittedPurchases()?.[1]).toMatchObject({
      quantity: 0.742,
      quantityUnit: 'KILOGRAM',
    });
  });

  it('refuses to submit a zero quantity', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReceiptScanPanel />);
    await scan(user);
    await screen.findByText('MILK 1L');

    await user.clear(screen.getByLabelText(/количество за ред 1/i));
    await user.type(screen.getByLabelText(/количество за ред 1/i), '0');
    await user.click(screen.getByRole('button', { name: /запази покупките/i }));

    expect(
      await screen.findByText(/невалидна сума в някой от редовете/i)
    ).toBeInTheDocument();
    expect(submittedPurchases()).toBeUndefined();
  });
});
