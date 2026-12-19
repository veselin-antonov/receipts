import { Outlet } from 'react-router';

import { AppNav } from '@/components/layout/AppNav';

// The frame of every signed-in page: the page, and the navigation. On a
// phone the page leaves room at the bottom for the fixed tab bar.
export const AppLayout = () => (
  <div className="flex min-h-svh flex-col">
    <div className="flex-1 pb-(--nav-height) md:pb-0">
      <Outlet />
    </div>
    <AppNav />
  </div>
);
