import { CircleCheck, Cookie, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import NewPurchaseDialog from '@/components/forms/new-purchase-dialog';
import ReceiptScanPanel from '@/components/receipts/ReceiptScanPanel';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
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

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 750;

const toTableRow = (purchase: Purchase) => {
  return (
    <TableRow key={purchase.id}>
      <TableCell>
        <div className="flex flex-row items-center gap-2 overflow-x-hidden">
          <Cookie />
          {purchase.product.name}
        </div>
      </TableCell>
      <TableCell>{formatEur(purchase.priceEur)}</TableCell>
      <TableCell
        className={purchase.quantityAssumed ? 'text-muted-foreground' : ''}
        title={
          purchase.quantityAssumed
            ? 'Количеството не е записано: стара покупка, приета за 1'
            : undefined
        }
      >
        {purchase.quantityAssumed ? '≈ ' : ''}
        {formatQuantity(purchase.quantity, purchase.quantityUnit)}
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
};

export const Purchases = () => {
  const { t } = useTranslation(['purchases', 'errors']);
  const errorMessage = useErrorMessage();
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

  // A new purchase is refetched by its mutation; show the first page, where
  // the newest purchases are.
  const showFirstPage = () => showPage(0);

  return (
    <div className="flex min-h-svh w-full items-center justify-center">
      <Card className="flex w-[800px] flex-col justify-between">
        <CardHeader className="px-7">
          <div className="relative">
            <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
            <Input
              type="search"
              placeholder="Търсене..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <NewPurchaseDialog
            buttonLabel="Нова Покупка"
            title="Нова покупка"
            description='Запазете нова покупка. Натиснете "Запази" когато сте готови.'
            onPurchaseCreated={showFirstPage}
          />
          <ReceiptScanPanel onPurchasesCreated={showFirstPage} />
        </CardHeader>
        <CardContent className="grow text-nowrap">
          {isPending ? (
            <Spinner className={'stroke-primary size-20 stroke-1'} />
          ) : error ? (
            <Alert variant="destructive">
              <AlertTitle>{t('purchases:loadFailed')}</AlertTitle>
              <AlertDescription>
                {errorMessage(error, t('errors:tryAgainLater'))}
              </AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">Продукт</TableHead>
                  <TableHead className="w-[10%]">Сума</TableHead>
                  <TableHead className="w-[10%]">Количество</TableHead>
                  <TableHead className="w-[20%]">Магазин</TableHead>
                  <TableHead className="w-[5%] text-center">
                    Намаление
                  </TableHead>
                  <TableHead className="w-[15%]">Дата</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchasesPage && purchasesPage.contents?.length ? (
                  purchasesPage.contents.map(toTableRow)
                ) : (
                  <TableRow>
                    <TableCell className="h-24 text-center" colSpan={6}>
                      Няма намерени покупки.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
        {purchasesPage && purchasesPage.totalPages > 0 && (
          <CardFooter>
            <PageSelector
              currentPage={purchasesPage.pageId + 1}
              pagesCount={purchasesPage.totalPages}
              onClick={(pageId) => showPage(pageId - 1)}
            />
          </CardFooter>
        )}
      </Card>
    </div>
  );
};
