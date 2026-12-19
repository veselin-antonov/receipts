import { ArrowLeft } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router';

import { PriceHistoryChart } from '@/components/product/PriceHistoryChart';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import StoreIcon from '@/components/ui/store-icon';
import { ApiError } from '@/lib/api';
import {
  formatDate,
  formatEur,
  formatQuantity,
  formatUnitPrice,
} from '@/lib/format';
import { useProductPrices } from '@/lib/queries';
import { routes } from '@/lib/routes';
import type {
  PricePurchase,
  PriceRef,
  PriceUnit,
  ProductPrices,
  Store,
} from '@/lib/types';
import { useErrorMessage } from '@/lib/useErrorMessage';

// The name a search result passes in the link's state, shown while the
// product loads. The page itself reads the product from the api by the id in
// the URL, so a new tab or a shared link works too.
const nameFromState = (state: unknown) =>
  typeof state === 'object' &&
  state !== null &&
  'name' in state &&
  typeof state.name === 'string'
    ? state.name
    : null;

const StoreLabel = ({ store }: { store: Store | null }) => {
  const { t } = useTranslation('product');
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <StoreIcon iconId={store?.iconID} size={16} />
      <span className="truncate">{store?.name ?? t('verdict.noStore')}</span>
    </span>
  );
};

const PriceFigure = ({
  label,
  priceRef,
  unit,
}: {
  label: string;
  priceRef: PriceRef;
  unit: PriceUnit | null;
}) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-muted-foreground text-sm">{label}</dt>
    <dd className="font-semibold tabular-nums">
      {formatUnitPrice(priceRef.unitPriceEur, unit)}
    </dd>
    <dd className="text-muted-foreground flex min-w-0 flex-col text-sm">
      <StoreLabel store={priceRef.store} />
      <span>{formatDate(priceRef.date)}</span>
    </dd>
  </div>
);

const AssumedNote = ({ prices }: { prices: ProductPrices }) => {
  const { t } = useTranslation('product');
  const { stats } = prices;
  return stats && stats.assumedCount > 0 ? (
    <p className="text-muted-foreground text-sm">
      {t('assumed', { count: stats.assumedCount, total: stats.count })}
    </p>
  ) : null;
};

// The answer to "is this a good price?", before any history (SPEC F2.2).
const Verdict = ({ prices }: { prices: ProductPrices }) => {
  const { t } = useTranslation('product');
  const { stats, stores, unit } = prices;
  if (!stats) return null;
  return (
    <section
      aria-label={t('verdict.label')}
      className="bg-card flex flex-col gap-4 rounded-xl border p-4 shadow-sm"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-sm">
          {t('verdict.typical')}
        </span>
        <span className="text-3xl font-semibold tabular-nums">
          {formatUnitPrice(stats.typicalUnitPriceEur, unit)}
        </span>
        <span className="text-muted-foreground text-sm">
          {t('verdict.basedOn', { count: stats.count })}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <PriceFigure
          label={t('verdict.lowest')}
          priceRef={stats.lowest}
          unit={unit}
        />
        <PriceFigure
          label={t('verdict.last')}
          priceRef={stats.last}
          unit={unit}
        />
      </dl>
      {stats.usualStore && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">
            {t('verdict.usualStore')}
          </span>
          <StoreLabel store={stats.usualStore} />
        </div>
      )}
      {stores.length > 1 && (
        <div className="flex flex-col gap-1">
          <h2 className="text-muted-foreground text-sm">
            {t('verdict.byStore')}
          </h2>
          <ul aria-label={t('verdict.byStore')} className="flex flex-col gap-1">
            {stores.map((s) => (
              <li
                key={s.store.id}
                className="flex items-center justify-between gap-2"
              >
                <StoreLabel store={s.store} />
                <span className="shrink-0 tabular-nums">
                  {formatUnitPrice(s.typicalUnitPriceEur, unit)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {unit === 'PIECE' && (
        <p className="text-muted-foreground text-sm">{t('verdict.perPiece')}</p>
      )}
      <AssumedNote prices={prices} />
    </section>
  );
};

const PurchaseRow = ({ purchase }: { purchase: PricePurchase }) => {
  const { t } = useTranslation('product');
  const quantity = formatQuantity(purchase.quantity, purchase.quantityUnit);
  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <span className="flex min-w-0 flex-col gap-0.5">
        <StoreLabel store={purchase.store} />
        <span className="text-muted-foreground text-sm">
          {formatDate(purchase.date)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
        {purchase.unitPriceEur !== null && (
          <span className="font-semibold tabular-nums">
            {formatUnitPrice(purchase.unitPriceEur, purchase.unit)}
          </span>
        )}
        <span className="text-muted-foreground text-sm tabular-nums">
          {formatEur(purchase.priceEur)}
          {quantity && (
            <>
              {' · '}
              <span
                title={
                  purchase.quantityAssumed
                    ? t('purchases.quantityAssumed')
                    : undefined
                }
              >
                {purchase.quantityAssumed ? '≈ ' : ''}
                {quantity}
              </span>
            </>
          )}
        </span>
        {purchase.discountAmountEur > 0 && (
          <span className="text-muted-foreground text-sm">
            {t('purchases.discount', {
              amount: formatEur(purchase.discountAmountEur),
            })}
          </span>
        )}
        {!purchase.comparable && (
          <span className="text-muted-foreground text-xs">
            {t('purchases.notCompared')}
          </span>
        )}
      </span>
    </li>
  );
};

const PriceHistory = ({ prices }: { prices: ProductPrices }) => {
  const { t } = useTranslation('product');
  const { stats, purchases, series, stores, unit } = prices;
  if (purchases.length === 0) {
    return <p className="text-muted-foreground">{t('neverBought')}</p>;
  }
  return (
    <>
      {!stats && <p className="text-muted-foreground">{t('noUnitPrice')}</p>}
      {stats && series.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('chart.title')}</h2>
          <PriceHistoryChart
            series={series}
            stores={stores}
            unit={unit}
            typicalUnitPriceEur={stats.typicalUnitPriceEur}
          />
        </section>
      )}
      <section className="flex flex-col">
        <h2 className="text-lg font-semibold">{t('purchases.title')}</h2>
        <ul
          aria-label={t('purchases.title')}
          className="divide-border divide-y"
        >
          {purchases.map((purchase) => (
            <PurchaseRow key={purchase.id} purchase={purchase} />
          ))}
        </ul>
      </section>
    </>
  );
};

const PageShell = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => {
  const { t } = useTranslation('product');
  const location = useLocation();
  const navigate = useNavigate();

  // Opened from the search, go back to it, so the search text and results
  // come back as they were. Opened directly, the link opens a new search.
  const backToSearch = (event: MouseEvent) => {
    if (location.key !== 'default') {
      event.preventDefault();
      void navigate(-1);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-6">
      <Link
        to={routes.search}
        onClick={backToSearch}
        className="text-primary flex items-center gap-1 text-sm underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" /> {t('backToSearch')}
      </Link>
      <h1 className="text-2xl font-semibold break-words">{title}</h1>
      {children}
    </main>
  );
};

// A product's page: the verdict first, then the price history graph and every
// purchase (SPEC F2.2, F2.4), for the product whose id is in the URL.
export const ProductPage = () => {
  const { t } = useTranslation('product');
  const errorMessage = useErrorMessage();
  const { id = '' } = useParams();
  const location = useLocation();
  const { data: prices, error, isPending } = useProductPrices(id);
  const stateName = nameFromState(location.state);

  if (error instanceof ApiError && error.status === 404) {
    return (
      <PageShell title={t('notFound')}>
        <p className="text-muted-foreground">{t('notFoundHint')}</p>
      </PageShell>
    );
  }
  if (error) {
    return (
      <PageShell title={stateName ?? t('title')}>
        <Alert variant="destructive">
          <AlertTitle>{t('loadFailed')}</AlertTitle>
          <AlertDescription>
            {errorMessage(error, t('tryAgain'))}
          </AlertDescription>
        </Alert>
      </PageShell>
    );
  }
  if (isPending) {
    return (
      <PageShell title={stateName ?? t('title')}>
        <Spinner className="stroke-primary mx-auto size-10 stroke-1" />
      </PageShell>
    );
  }
  return (
    <PageShell title={prices.product.name}>
      <Verdict prices={prices} />
      <PriceHistory prices={prices} />
    </PageShell>
  );
};
