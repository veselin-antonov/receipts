import { Link } from 'react-router';

import { AccountMessageCard } from '@/components/auth/AccountCards';
import { buttonVariants } from '@/components/ui/button-variants';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

export const NotVerified = () => {
  return (
    <AccountMessageCard title="Профилът не е потвърден">
      Не сте потвърдили профилът си, чрез линка изпратен на имейла ви.
      <br />
      Ако не намирате имейла, проверете папката за спам или изпратете нов линк
      за потвърждение чрез бутона отдолу.
      <Link
        to={routes.resendVerification}
        className={cn(buttonVariants({ variant: 'default' }), 'w-[50%]')}
      >
        Изпрати нов линк
      </Link>
    </AccountMessageCard>
  );
};
