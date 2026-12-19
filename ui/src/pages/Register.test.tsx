import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { Register } from '@/pages/Register';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

const submitRegistration = async (response: () => Response) => {
  server.use(http.post('/api/users/register', response));
  const user = userEvent.setup();
  renderWithClient(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  );

  await user.type(screen.getByLabelText('Имейл'), 'vesko@example.com');
  await user.type(screen.getByLabelText('Парола'), 'a-password');
  await user.type(screen.getByLabelText('Потвърдете паролата'), 'a-password');
  await user.click(screen.getByRole('button', { name: 'Регистриране' }));
};

describe('register page errors', () => {
  it('shows the rejected-registration text for a 400', async () => {
    await submitRegistration(() =>
      HttpResponse.json(
        { status: 400, detail: 'Email already taken' },
        { status: 400 }
      )
    );

    expect(
      await screen.findByText('Възникна грешка при регистрацията')
    ).toBeInTheDocument();
    expect(screen.queryByText(/email already taken/i)).not.toBeInTheDocument();
  });

  it('says there is no connection when the request gets no response', async () => {
    await submitRegistration(() => HttpResponse.error());

    expect(
      await screen.findByText(/няма връзка със сървъра/i)
    ).toBeInTheDocument();
  });

  it('falls back to the generic registration text for a server error', async () => {
    await submitRegistration(() =>
      HttpResponse.json(
        { status: 500, detail: 'Mail server down' },
        { status: 500 }
      )
    );

    expect(
      await screen.findByText(
        'Възникна грешка при регистрацията. Моля опитайте отново.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/mail server down/i)).not.toBeInTheDocument();
  });
});
