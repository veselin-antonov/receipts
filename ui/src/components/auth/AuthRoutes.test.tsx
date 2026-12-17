import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/components/auth/AuthContext';
import { PrivateRoute } from '@/components/auth/PrivateRoute';
import { PublicRoute } from '@/components/auth/PublicRoute';
import { authStatus } from '@/test/handlers';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const renderRoutes = (initialPath: string) =>
  renderWithClient(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<h1>Login page</h1>} />
          </Route>
          <Route element={<PrivateRoute />}>
            <Route path="/search" element={<h1>Search page</h1>} />
            <Route path="/purchases" element={<h1>Purchases page</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

describe('auth route guards', () => {
  it('restores authenticated state from the HttpOnly cookie on page refresh', async () => {
    let statusRequest: Request | undefined;
    server.use(
      http.get('/api/auth/status', ({ request }) => {
        statusRequest = request;
        return HttpResponse.text('3600000');
      })
    );

    renderRoutes('/purchases');

    await screen.findByRole('heading', { name: /purchases page/i });
    expect(statusRequest?.credentials).toBe('same-origin');
    expect(statusRequest?.headers.get('Authorization')).toBeNull();
    expect(
      screen.queryByRole('heading', { name: /login page/i })
    ).not.toBeInTheDocument();
  });

  it('keeps public routes in a pending state until the cookie auth check resolves, then sends a signed-in user to search', async () => {
    server.use(authStatus());

    renderRoutes('/login');

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: /login page/i })
      ).not.toBeInTheDocument()
    );
    await screen.findByRole('heading', { name: /search page/i });
  });

  it('sends a signed-out user from a private route to the login page', async () => {
    server.use(authStatus(null));

    renderRoutes('/purchases');

    await screen.findByRole('heading', { name: /login page/i });
    expect(
      screen.queryByRole('heading', { name: /purchases page/i })
    ).not.toBeInTheDocument();
  });
});
