import { Navigate, Outlet } from 'react-router';

import { useAuth } from '@/components/auth/useAuth';
import { PageLoader } from '@/components/ui/page-loader';
import { routes } from '@/lib/routes';

export const PrivateRoute = () => {
  const { isAuthInProgress, isAuthenticated } = useAuth();

  if (isAuthInProgress()) {
    console.log('Auth in progress.. waiting to render the private route');
    return <PageLoader />;
  } else if (isAuthenticated()) {
    console.log('Authenticated. Rendering private route...');
    return <Outlet />;
  } else {
    console.log('Not authenticated. Redirecting to login...');
    return <Navigate to={routes.login} />;
  }
};
