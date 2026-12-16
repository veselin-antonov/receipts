import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';

const SendVerification = () => {
  const { mutate: sendNewEmail, status } = useMutation({
    mutationFn: () => apiFetch('users/resend-verification', { method: 'POST' }),
    onError: (error) => console.error('Error:', error),
  });

  // The page's whole purpose: send a new link when it opens.
  useEffect(() => {
    sendNewEmail();
  }, [sendNewEmail]);

  const renderContent = () => {
    switch (status) {
      case 'idle':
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
    <Card className="mx-auto my-10 w-[90%] max-w-[600px] min-w-[400px] px-12 py-5 sm:mt-24">
      <CardHeader>
        <CardTitle className="text-center">Изпращане на нов линк</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center gap-6">
        {renderContent()}
      </CardContent>
    </Card>
  );
};

export default SendVerification;
