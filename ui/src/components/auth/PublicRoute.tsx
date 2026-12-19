import { Navigate, Outlet } from 'react-router';

import { useAuth } from '@/components/auth/useAuth';
import { PageLoader } from '@/components/ui/page-loader';
import { landingPath } from '@/lib/routes';

export const PublicRoute = () => {
  const { isAuthInProgress, isAuthenticated } = useAuth();

  if (isAuthInProgress()) {
    console.debug('Auth in progress.. waiting to render the public route');
    return <PageLoader />;
  }

  const authenticated = isAuthenticated();

  console.debug(
    authenticated
      ? 'Authenticated. Redirecting to dashboard...'
      : 'Not authenticated. Rendering public page...'
  );

  return !authenticated ? <Outlet /> : <Navigate to={landingPath} />;
};
