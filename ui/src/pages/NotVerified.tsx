import { Link } from 'react-router';

import { buttonVariants } from '@/components/ui/button-variants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

export const NotVerified = () => {
  return (
    <Card className="mx-auto my-10 w-[90%] max-w-[600px] px-6 py-5 sm:mt-24 sm:min-w-[400px] sm:px-12">
      <CardHeader>
        <CardTitle className="text-center">Профилът не е потвърден</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center gap-6">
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
      </CardContent>
    </Card>
  );
};
