import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/components/auth/AuthContext';
import { PublicRoute } from '@/components/auth/PublicRoute';
import { Login } from '@/pages/Login';
import { authStatus, authToken } from '@/test/handlers';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

// The login page as App.tsx mounts it: inside the real AuthProvider and
// PublicRoute, so a login attempt goes through the same auth state changes
// as in the browser. Rendering LoginForm on its own cannot show an error
// being lost to a remount.
const renderLoginRoute = () =>
  renderWithClient(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<Login />} />
            <Route
              path="/not-verified"
              element={<h1>Профилът не е потвърден</h1>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

const response = (status: number, body = '') =>
  HttpResponse.text(body, { status });

// No session cookie: the startup status check answers 401, then the login
// attempt gets `tokenResponse`.
const submitLogin = async (tokenResponse: () => Response) => {
  let tokenRequested = false;
  server.use(
    authStatus(null),
    authToken(tokenResponse, () => {
      tokenRequested = true;
    })
  );
  const user = userEvent.setup();
  renderLoginRoute();

  const submit = await screen.findByRole('button', { name: /влизане/i });
  await user.type(screen.getByLabelText('Имейл'), 'vesko@example.com');
  await user.type(screen.getByLabelText('Парола'), 'a-password');
  await user.click(submit);

  await expect.poll(() => tokenRequested).toBe(true);
};

describe('login page errors', () => {
  it.each([
    [
      'a 403 without the unverified code (CORS rejection)',
      () => response(403, 'Invalid CORS request'),
      /сървърът отказа достъп/i,
    ],
    [
      'a 401 (wrong credentials)',
      () => response(401),
      /неправилни имейл и\/или парола/i,
    ],
    [
      'a 429 (rate limited)',
      () => response(429),
      /твърде много неуспешни опити/i,
    ],
  ])('shows the error for %s on the login page', async (_, token, message) => {
    await submitLogin(token);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /влизане/i })).toBeEnabled();
  });

  it('goes to the not-verified page on ACCOUNT_NOT_VERIFIED', async () => {
    await submitLogin(() =>
      HttpResponse.json(
        { status: 403, error: 'ACCOUNT_NOT_VERIFIED' },
        { status: 403 }
      )
    );

    expect(
      await screen.findByRole('heading', { name: /профилът не е потвърден/i })
    ).toBeInTheDocument();
  });
});
