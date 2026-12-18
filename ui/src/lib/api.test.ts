import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { ApiError, apiFetch } from '@/lib/api';
import { server } from '@/test/server';

describe('apiFetch', () => {
  it('keeps the server detail for the console and the code for the screen', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    server.use(
      http.get('/api/products/by-barcode/123', () =>
        HttpResponse.json(
          {
            status: 400,
            detail: 'Barcode 123 has the wrong length',
            error: 'INVALID_BARCODE',
          },
          { status: 400 }
        )
      )
    );

    const error = await apiFetch('products/by-barcode/123').catch(
      (e: unknown) => e
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'INVALID_BARCODE' });
    expect(debug).toHaveBeenCalledWith(
      expect.stringContaining('products/by-barcode/123'),
      'INVALID_BARCODE',
      'Barcode 123 has the wrong length'
    );
  });

  it('turns a request that gets no response into an ApiError without a status', async () => {
    vi.spyOn(console, 'debug').mockImplementation(() => {});
    server.use(http.get('/api/products', () => HttpResponse.error()));

    const error = await apiFetch('products').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: undefined });
  });
});
