import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import NewPurchaseDialog from '@/components/forms/new-purchase-dialog';
import ReceiptScanPanel from '@/components/receipts/ReceiptScanPanel';
import { routes } from '@/lib/routes';

// Adding purchases: by scanning a receipt, or by hand. Once saved, the
// purchases list shows them, newest first.
export const Add = () => {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const showPurchases = () => void navigate(routes.purchases);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">{t('add.title')}</h1>
      <ReceiptScanPanel onPurchasesCreated={showPurchases} />
      <NewPurchaseDialog
        buttonLabel={t('add.newPurchase')}
        title={t('add.newPurchaseTitle')}
        description={t('add.newPurchaseDescription')}
        onPurchaseCreated={showPurchases}
      />
    </main>
  );
};
