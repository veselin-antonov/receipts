import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';

import { createQueryClient } from '@/lib/query-client';

// Renders with a QueryClient of its own, so no cached data leaks between
// tests.
export const renderWithClient = (ui: ReactElement) => {
  const queryClient = createQueryClient();
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    ),
  };
};
