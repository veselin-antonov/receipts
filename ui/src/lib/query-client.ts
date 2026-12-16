import { QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';
import { queryKeys } from '@/lib/queries';

// The app's QueryClient. A 401 on any query means the session cookie is gone:
// the auth status becomes "signed out", and the private routes send the user
// to the login page.
export const createQueryClient = () => {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          query.queryKey[0] !== queryKeys.authStatus[0]
        ) {
          queryClient.setQueryData(queryKeys.authStatus, null);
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
