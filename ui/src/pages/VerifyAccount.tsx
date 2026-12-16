import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { buttonVariants } from '@/components/ui/button-variants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiError, apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';

type VerificationStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'ERROR';

// The verify endpoint sends no error code: a 4xx means the link is expired
// or invalid; anything else went wrong on the way.
const failureStatus = (error: Error): VerificationStatus =>
  error instanceof ApiError &&
  error.status !== undefined &&
  error.status >= 400 &&
  error.status < 500
    ? 'FAILED'
    : 'ERROR';

const resendLink = (
  <Link
    to="/resend-verification"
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
            to="/login"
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
// the request, so it is a query keyed by the link: it runs once per link,
// also under StrictMode, and never again on focus or remount.
const VerifyAccountRequest = ({ queryString }: { queryString: string }) => {
  const verification = useQuery({
    queryKey: ['users', 'verify', queryString],
    queryFn: () =>
      apiFetch('users/verify' + queryString, { method: 'POST' }).then(
        () => true
      ),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const verificationStatus: VerificationStatus = verification.isSuccess
    ? 'SUCCESS'
    : verification.isError
      ? failureStatus(verification.error)
      : 'PENDING';
  const view = VIEWS[verificationStatus];

  return (
    <Card className="mx-auto my-10 w-[90%] max-w-[600px] min-w-[400px] px-12 py-5 sm:mt-24">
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
    return <Navigate to="/login" replace />;
  }
  return <VerifyAccountRequest queryString={queryString} />;
};

export default VerifyAccount;
