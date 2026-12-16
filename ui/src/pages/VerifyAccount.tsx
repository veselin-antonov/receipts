import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiError, apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';

type VerificationStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'ERROR';

// A 4xx means the link is expired or invalid; anything else went wrong on
// the way.
const failureStatus = (error: Error): VerificationStatus =>
  error instanceof ApiError &&
  error.status !== undefined &&
  error.status >= 400 &&
  error.status < 500
    ? 'FAILED'
    : 'ERROR';

const VerifyAccount = () => {
  const { search: queryString } = useLocation();
  const navigate = useNavigate();

  // The page lives at /verify (the link in the mail); the endpoint is
  // POST /api/users/verify, with the link's query string.
  const { mutate: verify, ...verification } = useMutation({
    mutationFn: (query: string) =>
      apiFetch('users/verify' + query, { method: 'POST' }),
    onError: (error) => console.error('Error:', error),
  });

  useEffect(() => {
    if (!queryString) {
      navigate('/login', { replace: true });
      return;
    }
    verify(queryString);
  }, [queryString, navigate, verify]);

  const verificationStatus: VerificationStatus = verification.isSuccess
    ? 'SUCCESS'
    : verification.isError
      ? failureStatus(verification.error)
      : 'PENDING';

  return (
    <Card className="mx-auto my-10 w-[90%] max-w-[600px] min-w-[400px] px-12 py-5 sm:mt-24">
      <CardHeader>
        <CardTitle className="text-center">
          {verificationStatus === 'PENDING' && (
            <span>Потвърждаване на профил...</span>
          )}
          {verificationStatus === 'SUCCESS' && (
            <span className="font-bold text-green-700">
              Потвърждението е успешно!
            </span>
          )}
          {verificationStatus === 'FAILED' && (
            <span className="font-bold text-red-700">
              Потвърждението е неуспешно!
            </span>
          )}
          {verificationStatus === 'ERROR' && (
            <span className="font-bold text-red-700">
              Грешка при потвърждението!
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center gap-6">
        {verificationStatus === 'PENDING' && (
          <Loader2 className="animate-spin" />
        )}
        {verificationStatus === 'SUCCESS' && (
          <>
            <p>
              Профилът ти е потвърден! Може да се впишеш чрез бутона отдолу.
            </p>
            <Link
              to="/login"
              className={cn(buttonVariants({ variant: 'default' }), 'w-[30%]')}
            >
              Влез
            </Link>
          </>
        )}
        {verificationStatus === 'FAILED' && (
          <>
            <p>
              Линкът за потвърждение е изтекъл или невалиден. Може да изпратите
              нов, като натиснете бутона отдолу.
            </p>
            <Link
              to="/resend-verification"
              className={cn(buttonVariants({ variant: 'default' }), 'w-[50%]')}
            >
              Изпрати нов линк
            </Link>
          </>
        )}
        {verificationStatus === 'ERROR' && (
          <>
            <p>
              Нещо се обърка при потвърждението на акаунта ви. <br />
              Моля генерирайте нов линк за потвърждение чрез бутона отдолу,
              който ще получите на имейла си.
            </p>
            <Link
              to="/resend-verification"
              className={cn(buttonVariants({ variant: 'default' }), 'w-[50%]')}
            >
              Изпрати нов линк
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default VerifyAccount;
