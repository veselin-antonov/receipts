import { createContext, use } from 'react';

export const AUTH_STATUS = {
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  AUTHENTICATED: 'AUTHENTICATED',
  PENDING: 'PENDING',
} as const;

export type AuthStatus = (typeof AUTH_STATUS)[keyof typeof AUTH_STATUS];

export interface AuthContextValue {
  authStatus: AuthStatus;
  isAuthenticated: () => boolean;
  isAuthInProgress: () => boolean;
  isUnauthenticated: () => boolean;
  // Records a successful login: the session lasts expirationPeriod ms.
  saveAuthExpiration: (expirationPeriod: number) => void;
  // Records that the session is gone, so the private routes go to the login.
  handleExpiredAuth: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = use(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return value;
}
