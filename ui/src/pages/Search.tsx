import { ChevronRight, Cookie, Search as SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import StoreIcon from '@/components/ui/store-icon';
import { formatDate, formatEur } from '@/lib/format';
import { useProductSearch } from '@/lib/queries';
import type { ProductSearchResult } from '@/lib/types';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { useErrorMessage } from '@/lib/useErrorMessage';
import { cn } from '@/lib/utils';

// Short enough to feel like every keystroke, long enough that a quick typist
// does not send a request per letter.
const SEARCH_DEBOUNCE_MS = 150;

const LastPurchase = ({
  lastPurchase,
}: Pick<ProductSearchResult, 'lastPurchase'>) =>
  lastPurchase ? (
    <span className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
      <StoreIcon iconId={lastPurchase.store.iconID} size={16} />
      <span className="truncate">{lastPurchase.store.name}</span>
      <span aria-hidden="true">·</span>
      <span className="shrink-0">{formatDate(lastPurchase.date)}</span>
    </span>
  ) : (
    <span className="text-muted-foreground text-sm">Не сте го купували</span>
  );

const ResultRow = ({ product }: { product: ProductSearchResult }) => (
  <li>
    <Link
      to={`/products/${product.id}`}
      state={{ name: product.name }}
      className="hover:bg-accent focus-visible:bg-accent flex items-center gap-3 rounded-md px-3 py-3 outline-hidden"
    >
      <Cookie className="text-muted-foreground size-5 shrink-0" />
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="line-clamp-2 font-medium break-words">
          {product.name}
        </span>
        <LastPurchase lastPurchase={product.lastPurchase} />
      </span>
      {product.lastPurchase && (
        <span className="shrink-0 font-semibold tabular-nums">
          {formatEur(product.lastPurchase.priceEur)}
        </span>
      )}
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </Link>
  </li>
);

const Results = ({ query }: { query: string }) => {
  const { t } = useTranslation('search');
  const errorMessage = useErrorMessage();
  const {
    data: results,
    isPending,
    isPlaceholderData,
    error,
  } = useProductSearch(query);

  if (query.trim() === '') {
    return (
      <p className="text-muted-foreground px-3 py-6 text-center">
        Започнете да пишете име на продукт, за да видите последната цена.
      </p>
    );
  }
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t('failed')}</AlertTitle>
        <AlertDescription>
          {errorMessage(error, t('tryAgainSoon'))}
        </AlertDescription>
      </Alert>
    );
  }
  // While the next query loads, the previous one's results are kept on
  // screen (useProductSearch), but they no longer match what is typed: an
  // empty list must not say "no matches", and old results are shown dimmed
  // and cannot be tapped.
  if (isPending || (isPlaceholderData && results.length === 0)) {
    return <Spinner className="stroke-primary mx-auto size-10 stroke-1" />;
  }
  if (results.length === 0) {
    return (
      <p className="text-muted-foreground px-3 py-6 text-center">
        Няма намерени продукти.
      </p>
    );
  }
  return (
    <ul
      aria-label="Резултати"
      aria-busy={isPlaceholderData}
      inert={isPlaceholderData}
      className={cn(
        'divide-border divide-y transition-opacity',
        isPlaceholderData && 'opacity-50'
      )}
    >
      {results.map((product) => (
        <ResultRow key={product.id} product={product} />
      ))}
    </ul>
  );
};

// The landing page: type a product, see what you last paid for it and where.
// The text is kept in the URL (?q=) as well, so going back from a product, or
// reloading, shows the same search.
export const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const changeQuery = (text: string) => {
    setQuery(text);
    // Replace, not push: one history entry for the search, not one per key.
    setSearchParams(text === '' ? {} : { q: text }, { replace: true });
  };
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-4 px-4 py-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Търсене</h1>
        <Link
          to="/purchases"
          className="text-primary text-sm underline-offset-4 hover:underline"
        >
          Покупки
        </Link>
      </div>
      <div className="relative">
        <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" />
        <Input
          type="search"
          aria-label="Търсене на продукт"
          placeholder="Мляко, хляб, банани..."
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 pl-10 text-base"
          value={query}
          onChange={(e) => changeQuery(e.target.value)}
        />
      </div>
      <Results query={debouncedQuery} />
    </main>
  );
};
