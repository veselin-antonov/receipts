import { Navigate } from 'react-router';

import { useAuth } from '@/components/auth/useAuth';
import { PageLoader } from '@/components/ui/page-loader';
import { landingPath, routes } from '@/lib/routes';

const Root = () => {
  const { isAuthInProgress, isAuthenticated } = useAuth();

  if (isAuthInProgress()) {
    console.log('Auth in progress.. waiting to redirect from root');
    return <PageLoader />;
  }

  if (!isAuthenticated()) {
    console.log('Redirecting to login');
    return <Navigate to={routes.login} />;
  } else {
    console.log('Redirecting to search');
    return <Navigate to={landingPath} />;
  }
};

export default Root;
