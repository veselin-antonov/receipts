// Server data, through TanStack Query: the query keys, and a hook per
// resource or change. Components read and write api data only through these
// hooks (or useMutation with apiFetch for a one-off request), never by
// keeping a copy of it in their own state.

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { apiFetchJson, jsonBody } from '@/lib/api';
import type {
  NewPurchase,
  Page,
  Product,
  Purchase,
  ScanResult,
  Store,
} from '@/lib/types';

export const queryKeys = {
  authStatus: ['auth', 'status'] as const,
  products: ['products'] as const,
  stores: ['stores'] as const,
  purchases: ['purchases'] as const,
  purchasesPage: (params: PurchasesPageParams) =>
    ['purchases', params] as const,
};

export const useProducts = () =>
  useQuery({
    queryKey: queryKeys.products,
    queryFn: ({ signal }) => apiFetchJson<Product[]>('products', { signal }),
  });

export const useStores = () =>
  useQuery({
    queryKey: queryKeys.stores,
    queryFn: ({ signal }) => apiFetchJson<Store[]>('stores', { signal }),
  });

export interface PurchasesPageParams {
  pageNumber: number;
  pageSize: number;
  searchQuery: string;
}

// One page of the user's purchases. While the next page or search loads, the
// previous page stays on screen (isPlaceholderData) instead of a spinner.
export const usePurchasesPage = (params: PurchasesPageParams) =>
  useQuery({
    queryKey: queryKeys.purchasesPage(params),
    queryFn: ({ signal }) =>
      apiFetchJson<Page<Purchase>>('purchases', {
        query: { ...params },
        signal,
      }),
    placeholderData: keepPreviousData,
  });

// Saving purchases can create products and stores by name, so all three
// lists are refetched.
const useInvalidatePurchaseData = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.purchases }),
      queryClient.invalidateQueries({ queryKey: queryKeys.products }),
      queryClient.invalidateQueries({ queryKey: queryKeys.stores }),
    ]);
};

export const useCreatePurchase = () => {
  const invalidate = useInvalidatePurchaseData();
  return useMutation({
    mutationFn: (purchase: NewPurchase) =>
      apiFetchJson<Purchase>('purchases', {
        method: 'POST',
        ...jsonBody(purchase),
      }),
    onSuccess: invalidate,
  });
};

export const useScanReceipt = () =>
  useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append('file', file);
      return apiFetchJson<ScanResult>('receipts/scan', {
        method: 'POST',
        body,
      });
    },
  });

export const useSubmitReceipt = () => {
  const invalidate = useInvalidatePurchaseData();
  return useMutation({
    mutationFn: (purchases: NewPurchase[]) =>
      apiFetchJson<Purchase[]>('receipts/submit', {
        method: 'POST',
        ...jsonBody({ purchases }),
      }),
    onSuccess: invalidate,
  });
};
