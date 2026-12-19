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

import { apiFetch, apiFetchJson, jsonBody } from '@/lib/api';
import type {
  NewPurchase,
  Page,
  Product,
  ProductPrices,
  ProductSearchResult,
  Purchase,
  ScanResult,
  Store,
} from '@/lib/types';

export const queryKeys = {
  authStatus: ['auth', 'status'] as const,
  products: ['products'] as const,
  productSearch: (query: string) => ['products', 'search', query] as const,
  productPrices: (productId: string) =>
    ['products', productId, 'prices'] as const,
  stores: ['stores'] as const,
  purchases: ['purchases'] as const,
  purchasesPage: (params: PurchasesPageParams) =>
    ['purchases', params] as const,
  verification: (queryString: string) =>
    ['users', 'verify', queryString] as const,
  resendVerification: ['users', 'resend-verification'] as const,
};

export const useProducts = () =>
  useQuery({
    queryKey: queryKeys.products,
    queryFn: ({ signal }) => apiFetchJson<Product[]>('products', { signal }),
  });

// Products matching what the user typed, best first, each with the user's
// last purchase of it. Nothing is sent for blank text. The previous results
// stay on screen while the next keystroke's load, so the list does not flash
// empty as the user types. Under the products key, so saving a purchase
// refetches it.
export const useProductSearch = (query: string) => {
  const q = query.trim();
  return useQuery({
    queryKey: queryKeys.productSearch(q),
    queryFn: ({ signal }) =>
      apiFetchJson<ProductSearchResult[]>('products/search', {
        query: { q },
        signal,
      }),
    enabled: q !== '',
    placeholderData: keepPreviousData,
  });
};

// A product's price history and verdict figures. Under the products key, so
// saving a purchase refetches it.
export const useProductPrices = (productId: string) =>
  useQuery({
    queryKey: queryKeys.productPrices(productId),
    queryFn: ({ signal }) =>
      apiFetchJson<ProductPrices>(
        `products/${encodeURIComponent(productId)}/prices`,
        { signal }
      ),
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

// One page of the user's purchases. Each page or search shows the spinner
// until it loads.
export const usePurchasesPage = (params: PurchasesPageParams) =>
  useQuery({
    queryKey: queryKeys.purchasesPage(params),
    queryFn: ({ signal }) =>
      apiFetchJson<Page<Purchase>>('purchases', {
        query: { ...params },
        signal,
      }),
  });

// A POST that a page sends when it opens, as a query: sent once per key (also
// under StrictMode), and never again on focus, reconnect or remount.
const pageOpenRequest = (endpoint: string) => ({
  queryFn: () =>
    apiFetch(endpoint, { method: 'POST' }).then(() => true as const),
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
});

// Verifies the account from the mail link's query string (user and token).
export const useVerification = (queryString: string) =>
  useQuery({
    queryKey: queryKeys.verification(queryString),
    ...pageOpenRequest('users/verify' + queryString),
  });

// Sends a new verification mail. Dropped from the cache on leaving the page
// (gcTime 0), so the next visit sends a new one.
export const useResendVerification = () =>
  useQuery({
    queryKey: queryKeys.resendVerification,
    ...pageOpenRequest('users/resend-verification'),
    gcTime: 0,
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
