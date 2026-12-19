import { CircleCheck, Cookie, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import PageSelector from '@/components/ui/page-selector';
import { Spinner } from '@/components/ui/spinner';
import Icon from '@/components/ui/store-icon';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatEur, formatQuantity } from '@/lib/format';
import { usePurchasesPage } from '@/lib/queries';
import type { Purchase } from '@/lib/types';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { useErrorMessage } from '@/lib/useErrorMessage';
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 750;

const Quantity = ({ purchase }: { purchase: Purchase }) => {
  const { t } = useTranslation('purchases');
  return (
    <span
      className={purchase.quantityAssumed ? 'text-muted-foreground' : ''}
      title={purchase.quantityAssumed ? t('quantityAssumed') : undefined}
    >
      {purchase.quantityAssumed ? '≈ ' : ''}
      {formatQuantity(purchase.quantity, purchase.quantityUnit)}
    </span>
  );
};

const PurchaseRow = ({ purchase }: { purchase: Purchase }) => (
  <TableRow>
    <TableCell>
      <div className="flex flex-row items-center gap-2 overflow-x-hidden">
        <Cookie />
        {purchase.product.name}
      </div>
    </TableCell>
    <TableCell>{formatEur(purchase.priceEur)}</TableCell>
    <TableCell>
      <Quantity purchase={purchase} />
    </TableCell>
    <TableCell>
      <div className="flex flex-row items-center gap-2">
        <Icon iconId={purchase.store.iconID} /> {purchase.store.name}
      </div>
    </TableCell>
    <TableCell>
      <div className="flex flex-row items-center justify-center">
        {purchase.discountAmountEur > 0 ? (
          <CircleCheck className="size-5 stroke-2 text-green-600" />
        ) : (
          <X className="size-5 stroke-2 text-red-600" />
        )}
      </div>
    </TableCell>
    <TableCell>{formatDate(purchase.date)}</TableCell>
  </TableRow>
);

const PurchasesTable = ({ purchases }: { purchases: Purchase[] }) => {
  const { t } = useTranslation('purchases');
  return (
    <Table className="text-nowrap">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40%]">{t('columns.product')}</TableHead>
          <TableHead className="w-[10%]">{t('columns.price')}</TableHead>
          <TableHead className="w-[10%]">{t('columns.quantity')}</TableHead>
          <TableHead className="w-[20%]">{t('columns.store')}</TableHead>
          <TableHead className="w-[5%] text-center">
            {t('columns.discount')}
          </TableHead>
          <TableHead className="w-[15%]">{t('columns.date')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {purchases.length ? (
          purchases.map((purchase) => (
            <PurchaseRow key={purchase.id} purchase={purchase} />
          ))
        ) : (
          <TableRow>
            <TableCell className="h-24 text-center" colSpan={6}>
              {t('noneFound')}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
};

// On a phone, each purchase is two lines instead of a six-column row: what
// and how much, then where and when.
const PurchaseListItem = ({ purchase }: { purchase: Purchase }) => {
  const { t } = useTranslation('purchases');
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="font-medium break-words">{purchase.product.name}</span>
        <span className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
          <Icon iconId={purchase.store.iconID} size={16} />
          <span className="truncate">{purchase.store.name}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{formatDate(purchase.date)}</span>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="font-semibold tabular-nums">
          {formatEur(purchase.priceEur)}
        </span>
        <span className="text-sm">
          <Quantity purchase={purchase} />
        </span>
        {purchase.discountAmountEur > 0 && (
          <span className="text-xs text-green-700">{t('discount')}</span>
        )}
      </span>
    </li>
  );
};

const PurchasesList = ({ purchases }: { purchases: Purchase[] }) => {
  const { t } = useTranslation('purchases');
  return purchases.length ? (
    <ul aria-label={t('title')} className="divide-border divide-y">
      {purchases.map((purchase) => (
        <PurchaseListItem key={purchase.id} purchase={purchase} />
      ))}
    </ul>
  ) : (
    <p className="text-muted-foreground py-6 text-center">{t('noneFound')}</p>
  );
};

export const Purchases = () => {
  const { t } = useTranslation(['purchases', 'common']);
  const errorMessage = useErrorMessage();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, SEARCH_DEBOUNCE_MS);
  // The page picked, for the search it was picked in: a new search starts
  // again from the first page.
  const [pageChoice, setPageChoice] = useState({ search: '', pageNumber: 0 });
  const pageNumber =
    pageChoice.search === debouncedSearch ? pageChoice.pageNumber : 0;
  const showPage = (page: number) =>
    setPageChoice({ search: debouncedSearch, pageNumber: page });

  const {
    data: purchasesPage,
    isPending,
    error,
  } = usePurchasesPage({
    pageNumber,
    pageSize: PAGE_SIZE,
    searchQuery: debouncedSearch,
  });
  const purchases = purchasesPage?.contents ?? [];

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-6 md:max-w-4xl">
      <h1 className="text-2xl font-semibold">{t('purchases:title')}</h1>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          type="search"
          placeholder={t('purchases:searchPlaceholder')}
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      {isPending ? (
        <Spinner className="stroke-primary mx-auto size-20 stroke-1" />
      ) : error ? (
        <Alert variant="destructive">
          <AlertTitle>{t('purchases:loadFailed')}</AlertTitle>
          <AlertDescription>
            {errorMessage(error, t('common:tryAgainLater'))}
          </AlertDescription>
        </Alert>
      ) : isPhone ? (
        <PurchasesList purchases={purchases} />
      ) : (
        <PurchasesTable purchases={purchases} />
      )}
      {purchasesPage && purchasesPage.totalPages > 0 && (
        <PageSelector
          currentPage={purchasesPage.pageId + 1}
          pagesCount={purchasesPage.totalPages}
          onClick={(pageId) => showPage(pageId - 1)}
        />
      )}
    </main>
  );
};
