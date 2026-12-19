import { Loader2 } from 'lucide-react';

import { AccountMessageCard } from '@/components/auth/AccountCards';
import { useResendVerification } from '@/lib/queries';

const SendVerification = () => {
  // The page's whole purpose: send a new link when it opens, once per visit.
  const { status } = useResendVerification();

  const renderContent = () => {
    switch (status) {
      case 'pending':
        return <Loader2 className="animate-spin" />;
      case 'success':
        return (
          <>
            <p>
              Линкът е изпратен. Моля последвайте инструкциите на полученият
              имейл.
            </p>
          </>
        );
      case 'error':
        return (
          <>
            <p>
              Възникна грешка при изпращането на линка. Моля опитайте след
              няколко минути.
            </p>
          </>
        );
    }
  };

  return (
    <AccountMessageCard title="Изпращане на нов линк">
      {renderContent()}
    </AccountMessageCard>
  );
};

export default SendVerification;
