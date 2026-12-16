import { MutationObserver } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiFetch, apiFetchJson } from '@/lib/api';
import { queryKeys } from '@/lib/queries';
import { createQueryClient } from '@/lib/query-client';
import { server } from '@/test/server';

const unauthorized = () => new HttpResponse(null, { status: 401 });

// A client signed in, with another user's data cached from before.
const signedInClient = () => {
  const queryClient = createQueryClient();
  queryClient.setQueryData(queryKeys.authStatus, 3600000);
  queryClient.setQueryData(queryKeys.products, [{ id: 'p', name: 'Мляко' }]);
  return queryClient;
};

describe('the session ends on a 401', () => {
  it('from a query: signed out, and no cached data is kept', async () => {
    server.use(http.get('/api/stores', unauthorized));
    const queryClient = signedInClient();

    await queryClient
      .fetchQuery({
        queryKey: queryKeys.stores,
        queryFn: () => apiFetchJson('stores'),
      })
      .catch(() => {});

    expect(queryClient.getQueryData(queryKeys.authStatus)).toBeNull();
    expect(queryClient.getQueryData(queryKeys.products)).toBeUndefined();
  });

  it('from a mutation: signed out, and no cached data is kept', async () => {
    server.use(http.post('/api/purchases', unauthorized));
    const queryClient = signedInClient();

    await new MutationObserver(queryClient, {
      mutationFn: () => apiFetch('purchases', { method: 'POST' }),
    })
      .mutate()
      .catch(() => {});

    expect(queryClient.getQueryData(queryKeys.authStatus)).toBeNull();
    expect(queryClient.getQueryData(queryKeys.products)).toBeUndefined();
  });
});
