// Wire shapes of the api, as docs/API_CONTRACTS.md describes them. Amounts are
// full-precision EUR numbers and dates ISO yyyy-MM-dd strings; see format.ts.

import type { QuantityUnit } from '@/lib/format';

export interface Product {
  id: string;
  name: string;
  iconID: string | null;
}

export interface Store {
  id: string;
  name: string;
  iconID: string | null;
}

// One result of GET /products/search: a catalog product with what the user
// last paid for it, or null if they never bought it.
export interface ProductSearchResult extends Product {
  relevance: number;
  purchaseCount: number;
  lastPurchase: {
    priceEur: number;
    date: string;
    store: Store;
  } | null;
}

export interface Purchase {
  id: string;
  product: Product;
  priceEur: number;
  date: string;
  store: Store;
  discountAmountEur: number;
  // Null on a legacy row the quantity migration has not reached yet.
  quantity: number | null;
  quantityUnit: QuantityUnit | null;
  quantityAssumed: boolean;
}

export interface Page<T> {
  contents: T[];
  pageId: number;
  totalPages: number;
}

// A purchase to save: POST /purchases and each row of POST /receipts/submit.
// Ids are null for a product or store the api should create by name.
export interface NewPurchase {
  productId?: string | null;
  productName: string;
  storeId?: string | null;
  storeName: string;
  price: number;
  date: string | null;
  quantity: number;
  quantityUnit: QuantityUnit;
  discountAmount?: number;
}

export interface ScannedPurchase {
  rawProductName?: string | null;
  productSuggestions?: Product[] | null;
  price?: number | null;
  quantity?: number | null;
  quantityUnit?: QuantityUnit | null;
  discountAmount?: number | null;
}

export interface ScanResult {
  storeSuggestion?: {
    storeSuggestion?: Store | null;
    rawStoreName?: string | null;
  } | null;
  rawStoreName?: string | null;
  purchaseDate?: string | null;
  purchases?: ScannedPurchase[] | null;
}

// GET /products/{id}/prices: a product's price history and verdict figures.
// Every price is a unit price in EUR, per `unit`.
export type PriceUnit = 'KILOGRAM' | 'LITER' | 'PIECE';

// One purchase's unit price, with where and when it was paid.
export interface PriceRef {
  purchaseId: string;
  unitPriceEur: number;
  store: Store | null;
  date: string;
}

export interface PriceStats {
  // Comparable purchases the figures come from, and how many of those have a
  // quantity the legacy migration assumed to be 1.
  count: number;
  assumedCount: number;
  // The median.
  typicalUnitPriceEur: number;
  lowest: PriceRef;
  last: PriceRef;
  usualStore: Store | null;
}

export interface StorePrice {
  store: Store;
  count: number;
  typicalUnitPriceEur: number;
  lowestUnitPriceEur: number;
  last: PriceRef;
}

// One dot on the history graph. `storeId` matches a `stores[].store.id`.
export interface PricePoint {
  purchaseId: string;
  date: string;
  unitPriceEur: number;
  storeId: string | null;
  quantityAssumed: boolean;
}

export interface PricePurchase {
  id: string;
  date: string;
  store: Store | null;
  // The line total, before the discount.
  priceEur: number;
  discountAmountEur: number;
  quantity: number | null;
  quantityUnit: QuantityUnit | null;
  quantityAssumed: boolean;
  // Null without a usable quantity.
  unitPriceEur: number | null;
  unit: PriceUnit | null;
  // Whether the figures include this purchase.
  comparable: boolean;
}

export interface ProductPrices {
  product: Product;
  // Null when no purchase has a usable quantity.
  unit: PriceUnit | null;
  // Null when no purchase is comparable.
  stats: PriceStats | null;
  // Cheapest typical price first.
  stores: StorePrice[];
  // Comparable purchases, oldest first.
  series: PricePoint[];
  // Every purchase, newest first.
  purchases: PricePurchase[];
}
