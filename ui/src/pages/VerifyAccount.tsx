import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { buttonVariants } from '@/components/ui/button-variants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiError } from '@/lib/api';
import { useVerification } from '@/lib/queries';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

type VerificationStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'ERROR';

// The verify endpoint sends no error code: a 400-409 means the link is
// expired or invalid; anything else (a 429, a 5xx, no network) went wrong on
// the way.
const failureStatus = (error: Error): VerificationStatus =>
  error instanceof ApiError &&
  error.status !== undefined &&
  error.status >= 400 &&
  error.status < 410
    ? 'FAILED'
    : 'ERROR';

const resendLink = (
  <Link
    to={routes.resendVerification}
    className={cn(buttonVariants({ variant: 'default' }), 'w-[50%]')}
  >
    Изпрати нов линк
  </Link>
);

// What the page shows for each outcome: the title and the card's body.
const VIEWS: Record<VerificationStatus, { title: ReactNode; body: ReactNode }> =
  {
    PENDING: {
      title: <span>Потвърждаване на профил...</span>,
      body: <Loader2 className="animate-spin" />,
    },
    SUCCESS: {
      title: (
        <span className="font-bold text-green-700">
          Потвърждението е успешно!
        </span>
      ),
      body: (
        <>
          <p>Профилът ти е потвърден! Може да се впишеш чрез бутона отдолу.</p>
          <Link
            to={routes.login}
            className={cn(buttonVariants({ variant: 'default' }), 'w-[30%]')}
          >
            Влез
          </Link>
        </>
      ),
    },
    FAILED: {
      title: (
        <span className="font-bold text-red-700">
          Потвърждението е неуспешно!
        </span>
      ),
      body: (
        <>
          <p>
            Линкът за потвърждение е изтекъл или невалиден. Може да изпратите
            нов, като натиснете бутона отдолу.
          </p>
          {resendLink}
        </>
      ),
    },
    ERROR: {
      title: (
        <span className="font-bold text-red-700">
          Грешка при потвърждението!
        </span>
      ),
      body: (
        <>
          <p>
            Нещо се обърка при потвърждението на акаунта ви. <br />
            Моля генерирайте нов линк за потвърждение чрез бутона отдолу, който
            ще получите на имейла си.
          </p>
          {resendLink}
        </>
      ),
    },
  };

// The page lives at /verify (the link in the mail); the endpoint is
// POST /api/users/verify, with the link's query string. Opening the page is
// the request, so it runs once per link.
const VerifyAccountRequest = ({ queryString }: { queryString: string }) => {
  const verification = useVerification(queryString);

  const verificationStatus: VerificationStatus = verification.isSuccess
    ? 'SUCCESS'
    : verification.isError
      ? failureStatus(verification.error)
      : 'PENDING';
  const view = VIEWS[verificationStatus];

  return (
    <Card className="mx-auto my-10 w-[90%] max-w-[600px] px-6 py-5 sm:mt-24 sm:min-w-[400px] sm:px-12">
      <CardHeader>
        <CardTitle className="text-center">{view.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center gap-6">
        {view.body}
      </CardContent>
    </Card>
  );
};

const VerifyAccount = () => {
  const { search: queryString } = useLocation();
  if (!queryString) {
    return <Navigate to={routes.login} replace />;
  }
  return <VerifyAccountRequest queryString={queryString} />;
};

export default VerifyAccount;
