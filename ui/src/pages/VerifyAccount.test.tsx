import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import VerifyAccount from '@/pages/VerifyAccount';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const renderAt = (path: string) =>
  renderWithClient(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route path="/verify" element={<VerifyAccount />} />
        </Routes>
      </MemoryRouter>
    </StrictMode>
  );

// Answers POST /users/verify with `respond`, and records each request's URL.
const verifyApi = (respond: () => Response) => {
  const urls: URL[] = [];
  server.use(
    http.post('/api/users/verify', ({ request }) => {
      urls.push(new URL(request.url));
      return respond();
    })
  );
  return urls;
};

describe('VerifyAccount', () => {
  it("verifies the mail link's user and token once, also under StrictMode", async () => {
    const urls = verifyApi(() => new HttpResponse(null, { status: 200 }));

    renderAt('/verify?user=a%40b.bg&token=t1');

    expect(
      await screen.findByText('Потвърждението е успешно!')
    ).toBeInTheDocument();
    expect(urls).toHaveLength(1);
    expect(urls[0]?.searchParams.get('user')).toBe('a@b.bg');
    expect(urls[0]?.searchParams.get('token')).toBe('t1');
  });

  it('offers a new link when the link is expired or invalid', async () => {
    verifyApi(() => new HttpResponse(null, { status: 400 }));

    renderAt('/verify?user=a%40b.bg&token=old');

    expect(
      await screen.findByText('Потвърждението е неуспешно!')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Изпрати нов линк' })
    ).toBeInTheDocument();
  });

  it('reports a server failure apart from a bad link', async () => {
    verifyApi(() => new HttpResponse(null, { status: 500 }));

    renderAt('/verify?user=a%40b.bg&token=t1');

    expect(
      await screen.findByText('Грешка при потвърждението!')
    ).toBeInTheDocument();
  });

  it('reports too many requests as a failure on the way, not a bad link', async () => {
    verifyApi(() => new HttpResponse(null, { status: 429 }));

    renderAt('/verify?user=a%40b.bg&token=t1');

    expect(
      await screen.findByText('Грешка при потвърждението!')
    ).toBeInTheDocument();
  });

  it('reports a network failure instead of waiting forever', async () => {
    verifyApi(() => HttpResponse.error());

    renderAt('/verify?user=a%40b.bg&token=t1');

    expect(
      await screen.findByText('Грешка при потвърждението!')
    ).toBeInTheDocument();
  });

  it('sends a visit without a link to the login page', async () => {
    renderAt('/verify');

    expect(
      await screen.findByRole('heading', { name: 'Login page' })
    ).toBeInTheDocument();
  });
});
