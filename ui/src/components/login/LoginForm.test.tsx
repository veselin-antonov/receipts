import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '@/components/auth/AuthContext';
import LoginForm from '@/components/login/LoginForm';
import { authStatus, authToken } from '@/test/handlers';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const renderLogin = () =>
  renderWithClient(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginForm />} />
          <Route path="/purchases" element={<h1>Purchases page</h1>} />
          <Route
            path="/not-verified"
            element={<h1>Профилът не е потвърден</h1>}
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

const submitLogin = async () => {
  const user = userEvent.setup();

  renderLogin();

  const submit = await screen.findByRole('button', { name: /влизане/i });
  await waitFor(() => expect(submit).toBeEnabled());

  await user.type(screen.getByLabelText('Имейл'), 'vesko@example.com');
  await user.type(screen.getByLabelText('Парола'), 'correct-password');
  await user.click(submit);
};

describe('LoginForm', () => {
  it('logs in with Basic credentials and navigates to the purchases', async () => {
    let tokenRequest: Request | undefined;
    server.use(
      authStatus(null),
      authToken(
        () => HttpResponse.text('3600000'),
        (request) => {
          tokenRequest = request;
        }
      )
    );

    await submitLogin();

    await screen.findByRole('heading', { name: /purchases page/i });
    expect(tokenRequest?.headers.get('Authorization')).toBe(
      `Basic ${btoa('vesko@example.com:correct-password')}`
    );
    expect(tokenRequest?.credentials).toBe('same-origin');
  });

  it('navigates to the not-verified page when the API says ACCOUNT_NOT_VERIFIED', async () => {
    server.use(
      authStatus(null),
      authToken(() =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Account Not Verified',
            status: 403,
            error: 'ACCOUNT_NOT_VERIFIED',
          },
          { status: 403 }
        )
      )
    );

    await submitLogin();

    expect(
      await screen.findByText(/профилът не е потвърден/i)
    ).toBeInTheDocument();
  });

  it('shows a generic error for a 403 without the unverified code', async () => {
    server.use(
      authStatus(null),
      // What Spring's CORS filter sends for a disallowed origin
      authToken(() =>
        HttpResponse.text('Invalid CORS request', { status: 403 })
      )
    );

    await submitLogin();

    await screen.findByText(/сървърът отказа достъп/i);
    expect(
      screen.queryByText(/профилът не е потвърден/i)
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /влизане/i })).toBeEnabled();
  });

  it('shows a generic error for a 403 with a different problem code', async () => {
    server.use(
      authStatus(null),
      authToken(() =>
        HttpResponse.json(
          { status: 403, error: 'SOMETHING_ELSE' },
          { status: 403 }
        )
      )
    );

    await submitLogin();

    await screen.findByText(/сървърът отказа достъп/i);
    expect(
      screen.queryByText(/профилът не е потвърден/i)
    ).not.toBeInTheDocument();
  });

  it('shows the generic error when the request fails on the network', async () => {
    server.use(
      authStatus(null),
      authToken(() => HttpResponse.error())
    );

    await submitLogin();

    await screen.findByText(/неизвестна грешка от сървъра/i);
    expect(screen.getByRole('button', { name: /влизане/i })).toBeEnabled();
  });
});
