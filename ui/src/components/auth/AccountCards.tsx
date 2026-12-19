import type { ReactNode } from 'react';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

// The cards of the signed-out pages, so their widths change in one place:
// full width less a margin on a phone, at least 400px from `sm`.

// A form under the logo, centred on the screen, with a line below it that
// links to the other form (log in, register).
export const AccountFormCard = ({
  title,
  footer,
  children,
}: {
  title: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) => (
  <div className="flex min-h-svh w-full items-center justify-center p-4">
    <Card className="w-full max-w-[600px] sm:w-[60%] sm:min-w-[400px]">
      <CardHeader className="place-items-center gap-1 p-6">
        <img src="logo.svg" alt="logo-image" className="w-12" />
        <CardTitle className="text-3xl font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex w-full justify-center">
        {children}
      </CardContent>
      <CardFooter className="mt-4 flex items-center justify-center text-center">
        {footer}
      </CardFooter>
    </Card>
  </div>
);

// A short message about the account (verifying it, a new link), with a title
// and the message centred below it.
export const AccountMessageCard = ({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) => (
  <Card className="mx-auto my-10 w-[90%] max-w-[600px] px-6 py-5 sm:mt-24 sm:min-w-[400px] sm:px-12">
    <CardHeader>
      <CardTitle className="text-center">{title}</CardTitle>
    </CardHeader>
    <CardContent className="flex flex-col items-center justify-center gap-6">
      {children}
    </CardContent>
  </Card>
);
