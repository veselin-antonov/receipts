import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';
import { queryKeys } from '@/lib/queries';

// Records that there is no session: the auth status becomes "signed out", so
// the private routes send the user to the login page, and every other cached
// response is dropped, so the next user to sign in never sees this one's data.
export const clearSession = (queryClient: QueryClient) => {
  queryClient.setQueryData(queryKeys.authStatus, null);
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== queryKeys.authStatus[0],
  });
};

const isUnauthorized = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

// The app's QueryClient. A 401 on any query or mutation means the session
// cookie is gone, so the session is cleared.
export const createQueryClient = () => {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (
          isUnauthorized(error) &&
          query.queryKey[0] !== queryKeys.authStatus[0]
        ) {
          clearSession(queryClient);
        }
      },
    }),
    mutationCache: new MutationCache({
      // A failed login's 401 clears a session that does not exist yet,
      // which is harmless.
      onError: (error) => {
        if (isUnauthorized(error)) {
          clearSession(queryClient);
        }
      },
    }),
    defaultOptions: {
      // A failed request shows its error at once, as before; the user retries
      // by acting again.
      queries: { retry: false },
    },
  });
  return queryClient;
};
