import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import {
  AUTH_STATUS,
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
} from '@/components/auth/useAuth';
import { apiFetch } from '@/lib/api';
import { queryKeys } from '@/lib/queries';
import { clearSession } from '@/lib/query-client';

const parseExpirationPeriod = (responseText: string) => {
  const expirationPeriod = Number.parseInt(responseText, 10);

  if (!Number.isFinite(expirationPeriod) || expirationPeriod <= 0) {
    throw new Error('Invalid auth status response');
  }

  return expirationPeriod;
};

// Asks the server whether the session cookie is still valid. Resolves to the
// session's expiration period, or null when there is no valid session.
const requestAuthStatus = async (): Promise<number | null> => {
  try {
    const response = await apiFetch('auth/status');
    return parseExpirationPeriod(await response.text());
  } catch (error) {
    console.error('Error fetching auth status:', error);
    return null;
  }
};

// Who is signed in is server state: the auth status query holds the session's
// expiration period, or null when there is none. It is checked once, on load;
// a login sets it, and a 401 from any other request clears it (query-client.ts).
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const { data: expirationPeriod, isPending } = useQuery({
    queryKey: queryKeys.authStatus,
    queryFn: requestAuthStatus,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const authStatus: AuthStatus = isPending
    ? AUTH_STATUS.PENDING
    : expirationPeriod
      ? AUTH_STATUS.AUTHENTICATED
      : AUTH_STATUS.UNAUTHENTICATED;

  const value: AuthContextValue = {
    authStatus,
    isAuthenticated: () => authStatus === AUTH_STATUS.AUTHENTICATED,
    isAuthInProgress: () => authStatus === AUTH_STATUS.PENDING,
    isUnauthenticated: () => authStatus === AUTH_STATUS.UNAUTHENTICATED,
    saveAuthExpiration: (period) =>
      queryClient.setQueryData(queryKeys.authStatus, period),
    handleExpiredAuth: () => clearSession(queryClient),
  };

  return <AuthContext value={value}>{children}</AuthContext>;
};
